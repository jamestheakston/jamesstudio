export async function onRequest(context) {
  const { request, env } = context;

  try {
    // Get the list of files from sitemap.xml
    const sitemapResponse = await fetch('https://jamesstudio.uk/sitemap.xml');
    const sitemapText = await sitemapResponse.text();
    
    // Parse sitemap using regex (simple XML parsing)
    const urlRegex = /<loc>(.*?)<\/loc>/g;
    const priorityRegex = /<priority>(.*?)<\/priority>/g;
    
    const urls = [];
    let match;
    
    // Extract all URLs
    while ((match = urlRegex.exec(sitemapText)) !== null) {
      urls.push(match[1]);
    }
    
    // Extract all priorities
    const priorities = [];
    while ((match = priorityRegex.exec(sitemapText)) !== null) {
      priorities.push(parseFloat(match[1]));
    }
    
    const files = [];
    let totalSize = 0;
    
    // Fetch actual sizes for each file
    for (let i = 0; i < urls.length; i++) {
      const loc = urls[i];
      const priority = priorities[i] || 0.5;
      
      try {
        // Try HEAD request first
        const headResponse = await fetch(loc, { method: 'HEAD' });
        const contentLength = headResponse.headers.get('Content-Length');
        
        if (contentLength) {
          const size = parseInt(contentLength);
          totalSize += size;
          files.push({
            url: loc,
            size: size,
            priority: priority
          });
        } else {
          // If no Content-Length, make GET request and use body size
          const getResponse = await fetch(loc);
          const text = await getResponse.text();
          const size = text.length;
          totalSize += size;
          files.push({
            url: loc,
            size: size,
            priority: priority,
            estimated: true
          });
        }
      } catch (error) {
        // If fetch fails, estimate size based on priority
        const estimatedSize = (priority * 100 + 50) * 1024;
        totalSize += estimatedSize;
        
        files.push({
          url: loc,
          size: estimatedSize,
          priority: priority,
          estimated: true
        });
      }
    }
    
    // Return response
    return new Response(JSON.stringify({
      totalSize: totalSize,
      files: files,
      fileCount: files.length
    }), {
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=300' // Cache for 5 minutes
      }
    });
    
  } catch (error) {
    return new Response(JSON.stringify({
      error: error.message
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }
}
