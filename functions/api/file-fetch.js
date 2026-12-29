export async function onRequest(context) {
  try {
    const owner = 'jamestheakston';
    const repo = 'jamesstudio';
    const branch = 'main';
    
    // Fetch all directories recursively
    const allFiles = [];
    
    async function fetchDirectory(path) {
      try {
        const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${path}?ref=${branch}`);
        const data = await response.json();
        
        if (Array.isArray(data)) {
          for (const item of data) {
            if (item.type === 'file') {
              allFiles.push(item);
            } else if (item.type === 'dir') {
              await fetchDirectory(item.path);
            }
          }
        }
      } catch (error) {
        console.error(`Error fetching ${path}:`, error);
      }
    }
    
    // Fetch root and all subdirectories
    await fetchDirectory('');
    
    // Convert GitHub files to site URLs and fetch sizes
    const siteFiles = [];
    let totalSize = 0;
    
    for (const file of allFiles) {
      // Skip certain files/directories
      if (file.path.startsWith('.git') || file.path.startsWith('.devin') || file.path.startsWith('node_modules')) {
        continue;
      }
      
      // Convert GitHub path to site URL
      let url;
      let priority = 0.5;
      
      if (file.path.startsWith('functions/')) {
        // Functions - show as .js files
        url = `https://jamesstudio.uk/${file.path}`;
        priority = 0.1;
      } else if (file.path.startsWith('projects/')) {
        url = `https://jamesstudio.uk/${file.path}`;
        priority = 0.8;
      } else if (file.path.startsWith('news/')) {
        url = `https://jamesstudio.uk/${file.path}`;
        priority = 0.7;
      } else if (file.path.startsWith('student/')) {
        url = `https://jamesstudio.uk/${file.path}`;
        priority = 0.3;
      } else if (file.path.startsWith('incident/')) {
        url = `https://jamesstudio.uk/${file.path}`;
        priority = 0.4;
      } else if (file.path === 'index.html') {
        url = 'https://jamesstudio.uk/';
        priority = 1.0;
      } else if (file.path === 'student.html') {
        url = 'https://jamesstudio.uk/student';
        priority = 0.5;
      } else if (file.path.endsWith('.html')) {
        url = `https://jamesstudio.uk/${file.path}`;
        // Assign priority based on filename
        if (file.path.includes('privacy') || file.path.includes('terms') || file.path.includes('compliance')) {
          priority = 0.3;
        } else if (file.path.includes('404') || file.path.includes('error') || file.path.includes('businesscard') || file.path.includes('startmail')) {
          priority = 0.1;
        } else if (file.path.includes('changelog')) {
          priority = 0.4;
        } else if (file.path.includes('securityalerts')) {
          priority = 0.5;
        } else if (file.path.includes('quotecallback') || file.path.includes('unsubscribe')) {
          priority = 0.3;
        } else if (file.path === '_browse.html') {
          url = 'https://jamesstudio.uk/_browse';
          priority = 0.1;
        }
      } else if (file.path.endsWith('.js') || file.path.endsWith('.json') || file.path.endsWith('.md')) {
        // Include JS, JSON, and MD files
        url = `https://jamesstudio.uk/${file.path}`;
        priority = 0.1;
      } else {
        // Skip other files
        continue;
      }
      
      // Fetch actual file size
      let size = 0;
      
      if (file.path.startsWith('functions/')) {
        // For functions, use GitHub API to get size
        size = file.size || 0;
      } else {
        // For other files, fetch from the site
        try {
          const response = await fetch(url, { method: 'HEAD' });
          const contentLength = response.headers.get('Content-Length');
          
          if (contentLength) {
            size = parseInt(contentLength, 10);
          } else {
            // Fallback to GET
            const getResponse = await fetch(url);
            const buffer = await getResponse.arrayBuffer();
            size = buffer.byteLength;
          }
        } catch (error) {
          // If file doesn't exist on the site, skip it
          continue;
        }
      }
      
      totalSize += size;
      siteFiles.push({
        url,
        size,
        priority
      });
    }
    
    // Add special URLs that might not be in GitHub (like /incidents)
    const specialUrls = [
      { url: 'https://jamesstudio.uk/incidents', priority: 0.5 },
      { url: 'https://jamesstudio.uk/securityalerts', priority: 0.5 }
    ];
    
    for (const special of specialUrls) {
      try {
        const response = await fetch(special.url, { method: 'HEAD' });
        const contentLength = response.headers.get('Content-Length');
        
        if (contentLength) {
          const size = parseInt(contentLength, 10);
          totalSize += size;
          siteFiles.push({
            url: special.url,
            size,
            priority: special.priority
          });
        }
      } catch (error) {
        // Skip if doesn't exist
      }
    }
    
    return new Response(JSON.stringify({
      totalSize,
      files: siteFiles,
      fileCount: siteFiles.length
    }), {
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=300'
      }
    });
  } catch (error) {
    return new Response(JSON.stringify({
      error: 'Failed to load file list',
      message: error.message
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }
}
