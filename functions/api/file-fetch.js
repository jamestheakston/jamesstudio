export async function onRequest(context) {
  try {
    const owner = 'jamestheakston';
    const repo = 'jamesstudio';
    const branch = 'main';
    
    // Use the Git Tree API to get all files at once
    const treeResponse = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`, {
      headers: {
        'User-Agent': 'JamesStudio-Site',
        'Accept': 'application/vnd.github.v3+json'
      }
    });
    
    if (!treeResponse.ok) {
      const errorText = await treeResponse.text();
      throw new Error(`GitHub API error: ${treeResponse.status} - ${errorText}`);
    }
    
    const treeData = await treeResponse.json();
    
    if (!treeData.tree) {
      throw new Error('Failed to fetch git tree - no tree data');
    }
    
    // Check if tree was truncated
    if (treeData.truncated) {
      throw new Error('Git tree was truncated - too many files');
    }
    
    const allFiles = treeData.tree.filter(item => item.type === 'blob');
    
    // Convert GitHub files to site URLs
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
      
      url = `https://jamesstudio.uk/${file.path}`;
      
      // Assign priority based on path
      if (file.path.startsWith('functions/')) {
        priority = 0.1;
      } else if (file.path.startsWith('projects/')) {
        priority = 0.8;
      } else if (file.path.startsWith('news/')) {
        priority = 0.7;
      } else if (file.path.startsWith('student/')) {
        priority = 0.3;
      } else if (file.path.startsWith('incident/')) {
        priority = 0.4;
      } else if (file.path === 'index.html') {
        url = 'https://jamesstudio.uk/';
        priority = 1.0;
      } else if (file.path === 'student.html') {
        url = 'https://jamesstudio.uk/student';
        priority = 0.5;
      } else if (file.path.includes('privacy') || file.path.includes('terms') || file.path.includes('compliance')) {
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
      
      // The git tree already includes each file's size, so no extra request is needed
      const size = file.size || 0;
      
      totalSize += size;
      siteFiles.push({
        path: file.path,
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
      const path = new URL(special.url).pathname.slice(1);
      // Don't list it twice if the repo already has this page
      if (siteFiles.some(f => f.path === path || f.path === `${path}.html`)) continue;
      
      try {
        const response = await fetch(special.url, { method: 'HEAD' });
        const contentLength = response.headers.get('Content-Length');
        
        if (contentLength) {
          const size = parseInt(contentLength, 10);
          totalSize += size;
          siteFiles.push({
            path,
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
      message: error.message,
      debug: error.toString()
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }
}