export async function onRequest(context) {
  try {
    // Fetch files.json from the same origin
    const filesResponse = await fetch('https://jamesstudio.uk/files.json');
    const filesData = await filesResponse.json();

    // Fetch actual file sizes for each file
    const filesWithSizes = await Promise.all(
      filesData.files.map(async (file) => {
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
