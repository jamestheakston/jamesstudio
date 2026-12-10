export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const { message } = await request.json();

    if (!message) {
      return new Response(JSON.stringify({ error: 'Message is required' }), {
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

    // Call Groq API with site context
    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        messages: [
          {
            role: 'system',
            content: `You are a helpful assistant for James Studio, a UK-based web development and design agency. Be friendly, professional, and helpful. Keep responses concise and relevant to web development, design, and the agency's services.

You have access to the latest information from jamesstudio.uk including:
- Main website content (services, about, contact)
- Latest news articles and blog posts
- Student discount information
- Pricing and project information

${siteContent ? `Here is the current site content:\n\n${siteContent}` : ''}

When answering questions, use this information. If the information isn't available here, suggest they visit https://jamesstudio.uk for more details or contact hello@jamesstudio.uk. For news-related questions, reference the specific articles when available.`
          },
          {
            role: 'user',
            content: message
          }
        ],
        temperature: 0.7,
        max_tokens: 500,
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
    const aiResponse = groqData.choices[0]?.message?.content || 'Sorry, I could not generate a response.';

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
