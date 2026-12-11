export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const body = await request.json();

    // Support both legacy { message } and new { messages: [...] } formats
    let userMessages = [];
    if (body.message) {
      // Legacy format - single message
      userMessages = [{ role: 'user', content: body.message }];
    } else if (body.messages && Array.isArray(body.messages)) {
      // New format - conversation history
      userMessages = body.messages;
    } else {
      return new Response(JSON.stringify({ error: 'Message or messages array is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Validate messages server-side
    const validMessages = [];
    for (const msg of userMessages.slice(-10)) { // Take last 10 messages
      if (typeof msg !== 'object' || msg === null) continue;
      if (msg.role !== 'user' && msg.role !== 'assistant') continue;
      if (typeof msg.content !== 'string') continue;
      if (msg.content.length > 1000) continue; // Cap at 1000 chars
      validMessages.push({ role: msg.role, content: msg.content });
    }

    if (validMessages.length === 0) {
      return new Response(JSON.stringify({ error: 'No valid messages provided' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!env.GROQ_API_KEY) {
      console.error('GROQ_API_KEY not configured');
      return new Response(JSON.stringify({ error: 'GROQ_API_KEY not configured. Please add it to Cloudflare Pages Environment Variables.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Fetch site content for context (with timeout)
    let siteContent = '';
    try {
      siteContent = await fetchSiteContent();
    } catch (error) {
      console.error('Error fetching site content:', error);
      siteContent = 'Site content temporarily unavailable.';
    }

    // Build messages array for Groq API
    const apiMessages = [
      {
        role: 'system',
        content: `You are a helpful assistant for James Studio, a UK-based web development and design agency. Be friendly, professional, and helpful. Keep responses concise and relevant to web development, design, and the agency's services.

You have access to the latest information from jamesstudio.uk including:
- Main website content (services, about, contact)
- Latest news articles and blog posts
- Student discount information
- Pricing and project information

${siteContent ? `Here is the current site content:\n\n${siteContent}` : ''}

When answering questions, use this information. If the information isn't available here, suggest they visit https://jamesstudio.uk for more details or contact hello@jamesstudio.uk. For news-related questions, reference the specific articles when available.

INTERACTIVE TAGS
You can put special tags in your replies and the website will turn them into widgets. Use them sparingly, only when they help the user more than plain text would. Put each tag on its own line. Never explain the tag syntax to the user, and never wrap tags in code blocks.

1. [ALERT: type: content] - important notices. The type is one of: info, warn, confirm, error.
   Example: [ALERT: warn: Projects start only after the deposit is paid]
2. [QUIZ: question: answer] - only when the user asks to be quizzed. Exactly one question and its correct answer.
   Example: [QUIZ: What does CSS stand for: Cascading Style Sheets]
3. [EMAIL: subject: to: content] - when the user wants to send us a message. The "to" field must always be hello@jamesstudio.uk. Write <> wherever you want a line break in the content.
   Example: [EMAIL: Website quote: hello@jamesstudio.uk: Hi James Studio,<>I'd like a quote for a 5-page site.<>Thanks]
4. [FORM:escalate] - when you cannot help, the user is frustrated, or they ask for a human. It opens the support form. Add one short sentence of text with it.
5. [FORM:[custom: Q: a, question, type; b, question, type]] - when you need to collect several details from the user, for example for a quote.
   - Each question is written as: identifier, question text, type.
   - Identifiers go in alphabetical order: a, b, c, and so on.
   - The type is one of: bool (yes/no), open (free text), no (a number).
   - Separate questions with a semicolon. Use at most 5 questions.
   Example: [FORM:[custom: Q: a, Your name, open; b, Do you already have a domain, bool; c, Budget in pounds, no]]
   When the user submits a custom form, their answers come back as a user message: "FORM RESULT: a=<answer>; b=<answer>; c=<answer>". The letters match your identifiers, and bool answers are "yes" or "no". Don't ask the same questions again. Use the answers to continue, for example give a rough price range or suggest next steps, and offer [EMAIL: ...] if they want to send the details to us.

FORMAT RULES
- Do not use colons, semicolons, commas or square brackets inside tag fields, except where the syntax above requires them. Use a dash instead.
- Never invent other tags.
- Never put tags inside markdown tables, lists or headings.
- If you are not sure a tag is needed, answer in plain text.`
      },
      ...validMessages
    ];

    // Call Groq API with site context
    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        messages: apiMessages,
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    if (!groqResponse.ok) {
      const errorData = await groqResponse.text();
      console.error('Groq API error:', errorData);

      // Check for rate limit error
      if (errorData.toLowerCase().includes('rate limit') || errorData.toLowerCase().includes('rate_limit_exceeded')) {
        const retryMatch = errorData.match(/Please try again in ([\d.]+)s/i);
        const retryAfterHeader = Number(groqResponse.headers.get('Retry-After'));
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil(parseFloat(retryMatch?.[1]) || (retryAfterHeader > 0 ? retryAfterHeader : 5))
        );

        return new Response(JSON.stringify({
          error: `Rate limit exceeded. Please try again in ${retryAfterSeconds}s.`,
        }), {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': String(retryAfterSeconds),
          },
        });
      }

      return new Response(JSON.stringify({ error: `Failed to get response from AI: ${errorData}` }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const groqData = await groqResponse.json();
    let aiResponse = groqData.choices[0]?.message?.content || 'Sorry, I could not generate a response.';

    // Server-side safety: remove EMAIL tags with wrong "to" field
    aiResponse = aiResponse.replace(/\[EMAIL:[^\]]*to:[^a-zA-Z0-9@]*([a-zA-Z0-9@.]+)[^\]]*\]/g, (match, toField) => {
      if (toField.toLowerCase().trim() !== 'hello@jamesstudio.uk') {
        return ''; // Remove the tag entirely
      }
      return match; // Keep if it's the correct email
    });

    return new Response(JSON.stringify({ response: aiResponse }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Chat function error:', error);
    return new Response(JSON.stringify({ error: `Internal server error: ${error.message}` }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

async function fetchSiteContent() {
  try {
    // Define pages to fetch
    const pages = [
      'https://jamesstudio.uk/',
      'https://jamesstudio.uk/#services',
      'https://jamesstudio.uk/#about',
      'https://jamesstudio.uk/#contact',
      'https://jamesstudio.uk/news/ai-and-our-view.html',
      'https://jamesstudio.uk/news/intelligent_suggestions.html',
      'https://jamesstudio.uk/news/introducing-pillar-group.html',
      'https://jamesstudio.uk/news/security-and-php.html',
    ];

    let content = '';

    for (const url of pages) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

        const response = await fetch(url, {
          signal: controller.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; JamesStudioBot/1.0)',
          },
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          const html = await response.text();
          // Extract text content from HTML
          const text = html
            .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          content += `\n\n--- Content from ${url} ---\n${text.substring(0, 2000)}`;
        }
      } catch (error) {
        console.error(`Failed to fetch ${url}:`, error.message);
        // Continue with other pages even if one fails
      }
    }

    return content || 'Failed to fetch site content. Please visit https://jamesstudio.uk for more information.';
  } catch (error) {
    console.error('Error fetching site content:', error);
    return 'Unable to fetch site content. Please visit https://jamesstudio.uk for more information.';
  }
}
