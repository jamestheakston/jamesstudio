export async function onRequest(context) {
  try {
    // Fetch file list from GitHub API
    const owner = 'jamestheakston';
    const repo = 'jamesstudio';
    const branch = 'main';
    
    // Fetch root directory contents
    const rootResponse = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/?ref=${branch}`);
    const rootData = await rootResponse.json();
    
    // Fetch subdirectories
    const subdirs = ['projects', 'news', 'student', 'incident', 'incidents'];
    const subdirPromises = subdirs.map(async (dir) => {
      try {
        const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${dir}?ref=${branch}`);
        const data = await response.json();
        return data;
      } catch (error) {
        return [];
      }
    });
    
    const subdirData = await Promise.all(subdirPromises);
    
    // Combine all files
    const allFiles = [...rootData, ...subdirData.flat()];
    
    // Filter for HTML files and specific paths
    const pages = allFiles
      .filter(item => {
        // Include HTML files
        if (item.name && item.name.endsWith('.html')) return true;
        // Include specific directories without extensions (like news/ai-and-our-view)
        if (item.type === 'dir') return false;
        // Include index pages without .html extension
        if (item.name === 'index' || item.name === 'student') return true;
        return false;
      })
      .map(item => {
        // Convert GitHub path to full URL
        let url;
        if (item.path.startsWith('projects/')) {
          url = `https://jamesstudio.uk/${item.path}`;
        } else if (item.path.startsWith('news/')) {
          url = `https://jamesstudio.uk/${item.path}`;
        } else if (item.path.startsWith('student/')) {
          url = `https://jamesstudio.uk/${item.path}`;
        } else if (item.path.startsWith('incident/')) {
          url = `https://jamesstudio.uk/${item.path}`;
        } else if (item.path === 'index.html') {
          url = 'https://jamesstudio.uk/';
        } else if (item.path === 'student') {
          url = 'https://jamesstudio.uk/student';
        } else {
          url = `https://jamesstudio.uk/${item.path}`;
        }
        
        // Assign priority based on path
        let priority = 0.5;
        if (url === 'https://jamesstudio.uk/') priority = 1.0;
        else if (url.includes('/projects/')) priority = 0.8;
        else if (url.includes('/news/')) priority = 0.7;
        else if (url.includes('/student/')) priority = 0.3;
        else if (url.includes('/incident')) priority = 0.4;
        else if (url.includes('privacy') || url.includes('terms') || url.includes('compliance')) priority = 0.3;
        else if (url.includes('404') || url.includes('error') || url.includes('businesscard') || url.includes('startmail')) priority = 0.1;
        
        return {
          url,
          priority,
          size: 0 // Will be filled in next step
        };
      });
    
    // Add manually curated pages that might not be in GitHub (like /incidents)
    const curatedPages = [
      { url: 'https://jamesstudio.uk/incidents', priority: 0.5, size: 0 },
      { url: 'https://jamesstudio.uk/student', priority: 0.5, size: 0 },
      { url: 'https://jamesstudio.uk/changelog.html', priority: 0.4, size: 0 },
      { url: 'https://jamesstudio.uk/pillargroup.html', priority: 0.5, size: 0 },
      { url: 'https://jamesstudio.uk/securityalerts', priority: 0.5, size: 0 },
      { url: 'https://jamesstudio.uk/quotecallback.html', priority: 0.3, size: 0 },
      { url: 'https://jamesstudio.uk/unsubscribe.html', priority: 0.1, size: 0 },
      { url: 'https://jamesstudio.uk/error-directory.html', priority: 0.1, size: 0 },
      { url: 'https://jamesstudio.uk/businesscard.html', priority: 0.1, size: 0 },
      { url: 'https://jamesstudio.uk/startmail.html', priority: 0.1, size: 0 },
      { url: 'https://jamesstudio.uk/_browse', priority: 0.1, size: 0 }
    ];
    
    // Merge and deduplicate
    const allPages = [...pages, ...curatedPages];
    const uniquePages = [];
    const seenUrls = new Set();
    
    for (const page of allPages) {
      if (!seenUrls.has(page.url)) {
        seenUrls.add(page.url);
        uniquePages.push(page);
      }
    }
    
    // Fetch actual file sizes for each file
    const filesWithSizes = await Promise.all(
      uniquePages.map(async (file) => {
        try {
          const response = await fetch(file.url, { method: 'HEAD' });
          const contentLength = response.headers.get('Content-Length');
          
          if (contentLength) {
            return {
              ...file,
              size: parseInt(contentLength, 10)
            };
          } else {
            // Fallback to GET if HEAD doesn't return Content-Length
            const getResponse = await fetch(file.url);
            const buffer = await getResponse.arrayBuffer();
            return {
              ...file,
              size: buffer.byteLength
            };
          }
        } catch (error) {
          // If file fetch fails, return with size 0
          return {
            ...file,
            size: 0
          };
        }
      })
    );

    // Calculate total size
    const totalSize = filesWithSizes.reduce((sum, file) => sum + (file.size || 0), 0);

    return new Response(JSON.stringify({
      totalSize,
      files: filesWithSizes,
      fileCount: filesWithSizes.length
    }), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=300' // Cache for 5 minutes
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
