const { Api } = require('figma-api');
const fetch = require('node-fetch');
const FigmaRenderer = require('../utils/figmaRenderer');

// Figma API configuration
const FIGMA_ACCESS_TOKEN = process.env.FIGMA_ACCESS_TOKEN;

if (!FIGMA_ACCESS_TOKEN) {
  console.warn('FIGMA_ACCESS_TOKEN environment variable is not set');
}

const figmaApi = new Api({
  personalAccessToken: FIGMA_ACCESS_TOKEN,
});



// Extract file key from Figma URL with enhanced validation
function extractFileKey(figmaUrl) {
  if (!figmaUrl || typeof figmaUrl !== 'string') {
    throw new Error('Invalid Figma URL: URL must be a non-empty string');
  }
  
  // Support multiple Figma URL formats:
  // - https://www.figma.com/file/[fileKey]/...
  // - https://www.figma.com/design/[fileKey]/...
  // - https://www.figma.com/community/file/[fileKey]/...
  // - https://figma.com/file/[fileKey]/... (without www)
  const regex = /(?:https?:\/\/)?(?:www\.)?figma\.com\/(?:file|design|community\/file)\/([a-zA-Z0-9]{15,})/;
  const match = figmaUrl.match(regex);
  
  if (!match || !match[1]) {
    throw new Error('Invalid Figma URL format. Please use a valid Figma file URL (e.g., https://www.figma.com/file/...)');
  }
  
  return match[1];
}

// Extract node ID from Figma URL with validation
function extractNodeId(figmaUrl) {
  if (!figmaUrl || typeof figmaUrl !== 'string') {
    return null;
  }
  
  const regex = /node-id=([^&]+)/;
  const match = figmaUrl.match(regex);
  if (match) {
    try {
      let nodeId = decodeURIComponent(match[1]);
      nodeId = nodeId.replace(/-/g, ':');
      return nodeId;
    } catch (error) {
      console.warn('Failed to decode node ID:', error.message);
      return null;
    }
  }
  return null;
}

// Enhanced color conversion with proper alpha handling
function rgbToHex(r, g, b, a = 1) {
  const toHex = (c) => {
    const value = Math.round(Math.max(0, Math.min(1, c)) * 255);
    const hex = value.toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  
  if (a < 1) {
    const rgbValues = `${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}`;
    return `rgba(${rgbValues}, ${Math.round(a * 1000) / 1000})`;
  }
  
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// Extract comprehensive color information
function extractColor(fill) {
  if (!fill || !fill.color) return null;
  
  const { r, g, b } = fill.color;
  const opacity = fill.opacity !== undefined ? fill.opacity : (fill.color.a !== undefined ? fill.color.a : 1);
  
  return rgbToHex(r, g, b, opacity);
}

// Extract gradient information
function extractGradient(fill) {
  if (!fill.gradientStops) return null;
  
  const stops = fill.gradientStops.map(stop => {
    const color = rgbToHex(stop.color.r, stop.color.g, stop.color.b, stop.color.a || 1);
    return `${color} ${Math.round(stop.position * 100)}%`;
  }).join(', ');
  
  // Determine gradient direction based on type
  let direction = 'to right';
  if (fill.type === 'GRADIENT_LINEAR') {
    const angle = Math.atan2(
      fill.gradientTransform[0][1],
      fill.gradientTransform[0][0]
    ) * 180 / Math.PI;
    direction = `${Math.round(angle)}deg`;
  }
  
  return `linear-gradient(${direction}, ${stops})`;
}

// Extract shadow effects
function extractShadows(effects) {
  if (!effects || !effects.length) return null;
  
  const shadows = effects
    .filter(effect => effect.type === 'DROP_SHADOW' && effect.visible !== false)
    .map(effect => {
      const color = rgbToHex(
        effect.color.r,
        effect.color.g,
        effect.color.b,
        effect.color.a || 1
      );
      return `${effect.offset.x}px ${effect.offset.y}px ${effect.radius}px ${color}`;
    });
  
  return shadows.length > 0 ? shadows.join(', ') : null;
}

// Extract typography information
function extractTypography(node) {
  if (!node.style) return {};
  
  const typography = {
    fontSize: node.style.fontSize || 16,
    fontFamily: node.style.fontFamily || 'Inter',
    fontWeight: node.style.fontWeight || 400,
    lineHeight: node.style.lineHeightPx || node.style.lineHeightPercentFontSize || 'normal',
    letterSpacing: node.style.letterSpacing || 0,
    textAlign: node.style.textAlignHorizontal?.toLowerCase() || 'left',
    textDecoration: node.style.textDecoration?.toLowerCase() || 'none'
  };
  
  return typography;
}

// Generate Tailwind classes for typography
function getTypographyClasses(typography) {
  const classes = [];
  
  // Font size - use exact pixel values for precision
  classes.push(`text-[${typography.fontSize}px]`);
  
  // Font family mapping
  const fontFamilyMap = {
    'Inter': 'font-inter',
    'Roboto': 'font-roboto',
    'Open Sans': 'font-open-sans',
    'Lato': 'font-lato',
    'Montserrat': 'font-montserrat',
    'Poppins': 'font-poppins'
  };
  
  const fontClass = fontFamilyMap[typography.fontFamily] || 'font-sans';
  classes.push(fontClass);
  
  // Font weight
  const weightMap = {
    100: 'font-thin',
    200: 'font-extralight',
    300: 'font-light',
    400: 'font-normal',
    500: 'font-medium',
    600: 'font-semibold',
    700: 'font-bold',
    800: 'font-extrabold',
    900: 'font-black'
  };
  
  classes.push(weightMap[typography.fontWeight] || 'font-normal');
  
  // Text alignment
  const alignMap = {
    'left': 'text-left',
    'center': 'text-center',
    'right': 'text-right',
    'justified': 'text-justify'
  };
  
  classes.push(alignMap[typography.textAlign] || 'text-left');
  
  return classes;
}

// Generate comprehensive CSS for backgrounds
function generateBackgroundCSS(node) {
  if (!node.fills || !node.fills.length) return null;
  
  const fill = node.fills[0]; // Use first fill
  
  switch (fill.type) {
    case 'SOLID':
      return `background-color: ${extractColor(fill)}`;
    
    case 'GRADIENT_LINEAR':
    case 'GRADIENT_RADIAL':
    case 'GRADIENT_ANGULAR':
    case 'GRADIENT_DIAMOND':
      return `background: ${extractGradient(fill)}`;
    
    case 'IMAGE':
      if (fill.imageRef) {
        return `background-image: url('${fill.imageRef}'); background-size: cover; background-position: center; background-repeat: no-repeat`;
      }
      break;
  }
  
  return null;
}

// Generate border CSS
function generateBorderCSS(node) {
  const styles = [];
  
  if (node.strokes && node.strokes.length > 0) {
    const stroke = node.strokes[0];
    const color = extractColor(stroke);
    const weight = node.strokeWeight || 1;
    styles.push(`border: ${weight}px solid ${color}`);
  }
  
  if (node.cornerRadius) {
    styles.push(`border-radius: ${node.cornerRadius}px`);
  } else if (node.rectangleCornerRadii) {
    const [tl, tr, br, bl] = node.rectangleCornerRadii;
    styles.push(`border-radius: ${tl}px ${tr}px ${br}px ${bl}px`);
  }
  
  return styles.length > 0 ? styles.join('; ') : null;
}

// Convert Figma node to HTML using improved responsive approach
function nodeToHtml(node, depth = 0, parentBounds = null, images = {}) {
  return improvedNodeToHtml(node, depth, parentBounds, images, depth === 0);
}

// Legacy function for handling images (still needed)
function handleImageNode(node, classes, inlineStyles, indent, images = {}) {
  let html = '';
  let imageUrl = '';
  
  if (node.fills && node.fills.length > 0) {
    const imageFill = node.fills.find(fill => fill.type === 'IMAGE');
    if (imageFill && imageFill.imageRef && images[imageFill.imageRef]) {
      imageUrl = images[imageFill.imageRef];
    }
  }
  
  if (imageUrl) {
    inlineStyles.push(`background-image: url('${imageUrl}')`);
    inlineStyles.push('background-size: cover');
    inlineStyles.push('background-position: center');
    inlineStyles.push('background-repeat: no-repeat');
  }
  
  const imageBorderCSS = generateBorderCSS(node);
  if (imageBorderCSS) inlineStyles.push(imageBorderCSS);
  
  html += `${indent}<div class="${classes.join(' ')}" style="${inlineStyles.join('; ')}"></div>`;
  
  return html;
}

// Generate comprehensive font imports
function generateFontImports(nodes) {
  const fonts = new Set();
  
  function collectFonts(node) {
    if (node.type === 'TEXT' && node.style && node.style.fontFamily) {
      fonts.add(node.style.fontFamily);
    }
    
    if (node.children) {
      node.children.forEach(collectFonts);
    }
  }
  
  nodes.forEach(collectFonts);
  
  const fontImports = [];
  const fontFaces = [];
  
  fonts.forEach(font => {
    switch (font) {
      case 'Inter':
        fontImports.push('@import url("https://fonts.googleapis.com/css2?family=Inter:wght@100;200;300;400;500;600;700;800;900&display=swap");');
        fontFaces.push('.font-inter { font-family: "Inter", sans-serif; }');
        break;
      case 'Roboto':
        fontImports.push('@import url("https://fonts.googleapis.com/css2?family=Roboto:wght@100;300;400;500;700;900&display=swap");');
        fontFaces.push('.font-roboto { font-family: "Roboto", sans-serif; }');
        break;
      case 'Poppins':
        fontImports.push('@import url("https://fonts.googleapis.com/css2?family=Poppins:wght@100;200;300;400;500;600;700;800;900&display=swap");');
        fontFaces.push('.font-poppins { font-family: "Poppins", sans-serif; }');
        break;
      case 'Montserrat':
        fontImports.push('@import url("https://fonts.googleapis.com/css2?family=Montserrat:wght@100;200;300;400;500;600;700;800;900&display=swap");');
        fontFaces.push('.font-montserrat { font-family: "Montserrat", sans-serif; }');
        break;
      default:
        // For custom fonts, try Google Fonts
        const fontName = font.replace(/\s+/g, '+');
        fontImports.push(`@import url("https://fonts.googleapis.com/css2?family=${fontName}:wght@100;200;300;400;500;600;700;800;900&display=swap");`);
        const className = font.toLowerCase().replace(/\s+/g, '-');
        fontFaces.push(`.font-${className} { font-family: "${font}", sans-serif; }`);
        break;
    }
  });
  
  return { fontImports, fontFaces };
}




// Test function for text color extraction debugging
exports.testTextColors = async (req, res) => {
  try {
    const FigmaRenderer = require('../utils/figmaRenderer');
    const renderer = new FigmaRenderer();
    
    // Run the test
    renderer.testTextColorExtraction();
    
    res.json({
      success: true,
      message: 'Text color extraction test completed. Check server logs for detailed output.'
    });
  } catch (error) {
    console.error('Error in text color test:', error);
    res.status(500).json({ error: 'Test failed', details: error.message });
  }
};

// Test function for image extraction debugging
exports.testImageExtraction = async (req, res) => {
  try {
    const FigmaRenderer = require('../utils/figmaRenderer');
    const renderer = new FigmaRenderer();
    
    // Run the test
    renderer.testImageExtraction();
    
    res.json({
      success: true,
      message: 'Image extraction test completed. Check server logs for detailed output.'
    });
  } catch (error) {
    console.error('Error in image extraction test:', error);
    res.status(500).json({ error: 'Test failed', details: error.message });
  }
};

// Main function to generate from Figma
exports.generateFromFigma = async (req, res) => {
  try {
    console.log('=== FIGMA CONTROLLER DEBUG ===');
    console.log('Request body:', req.body);
    const { figmaUrl } = req.body;
    console.log('Extracted figmaUrl:', figmaUrl);
    
    // Enhanced input validation
    if (!figmaUrl) {
      return res.status(400).json({ 
        error: 'Figma URL is required',
        details: 'Please provide a valid Figma file URL'
      });
    }
    
    if (typeof figmaUrl !== 'string' || figmaUrl.trim().length === 0) {
      return res.status(400).json({ 
        error: 'Invalid Figma URL format',
        details: 'URL must be a non-empty string'
      });
    }
    
    // Check if Figma token is configured
    if (!FIGMA_ACCESS_TOKEN) {
      return res.status(500).json({ 
        error: 'Figma API not configured',
        details: 'FIGMA_ACCESS_TOKEN environment variable is not set. Please configure your Figma personal access token.'
      });
    }
    
    let fileKey, nodeId;
    
    try {
      fileKey = extractFileKey(figmaUrl.trim());
      nodeId = extractNodeId(figmaUrl.trim());
    } catch (urlError) {
      return res.status(400).json({ 
        error: 'Invalid Figma URL',
        details: urlError.message
      });
    }
    
    console.log('Extracted fileKey:', fileKey);
    console.log('Extracted nodeId:', nodeId);
    
    console.log(`Fetching Figma file: ${fileKey}${nodeId ? `, node: ${nodeId}` : ''}`);    
    
    // Fetch file data using direct fetch with enhanced error handling
    let response, fileData;
    
    try {
      response = await fetch(`https://api.figma.com/v1/files/${fileKey}`, {
        headers: {
          'X-Figma-Token': FIGMA_ACCESS_TOKEN
        },
        timeout: 30000 // 30 second timeout
      });
    } catch (fetchError) {
      console.error('Network error fetching Figma file:', fetchError);
      return res.status(503).json({ 
        error: 'Network error',
        details: 'Failed to connect to Figma API. Please check your internet connection and try again.'
      });
    }
    
    if (!response.ok) {
      console.error('Figma API error:', response.status, response.statusText);
      
      let errorDetails = `HTTP ${response.status}: ${response.statusText}`;
      
      switch (response.status) {
        case 400:
          errorDetails = 'Invalid request. Please check your Figma URL format.';
          break;
        case 401:
          errorDetails = 'Invalid or expired Figma access token. Please check your API configuration.';
          break;
        case 403:
          errorDetails = 'Access denied. The file may be private or your token lacks permission.';
          break;
        case 404:
          errorDetails = 'Figma file not found. Please check if the file exists and is accessible.';
          break;
        case 429:
          errorDetails = 'Rate limit exceeded. Please try again in a few minutes.';
          break;
        case 500:
        case 502:
        case 503:
          errorDetails = 'Figma API is temporarily unavailable. Please try again later.';
          break;
      }
      
      return res.status(response.status).json({ 
        error: 'Figma API error',
        details: errorDetails
      });
    }
    
    try {
      fileData = await response.json();
    } catch (parseError) {
      console.error('Failed to parse Figma API response:', parseError);
      return res.status(500).json({ 
        error: 'Invalid API response',
        details: 'Failed to parse response from Figma API'
      });
    }
    const fileResponse = { data: fileData }; // Maintain compatibility with existing code
    
    let nodesToProcess = [];
    
    if (nodeId) {
      // Find specific node
      function findNode(nodes, targetId) {
        for (const node of nodes) {
          if (node.id === targetId) {
            return node;
          }
          if (node.children) {
            const found = findNode(node.children, targetId);
            if (found) return found;
          }
        }
        return null;
      }
      
      const targetNode = findNode(fileResponse.data.document.children, nodeId);
      if (targetNode) {
        nodesToProcess = [targetNode];
      } else {
        return res.status(404).json({ 
          error: 'Specified node not found',
          details: `Node with ID '${nodeId}' was not found in the Figma file. Please check the node ID in your URL.`
        });
      }
    } else {
      // Use all top-level frames
      nodesToProcess = fileResponse.data.document.children.filter(node => 
        node.type === 'FRAME' || node.type === 'COMPONENT' || node.type === 'COMPONENT_SET'
      );
    }
    
    if (nodesToProcess.length === 0) {
      return res.status(404).json({ 
        error: 'No processable nodes found',
        details: 'The Figma file does not contain any frames, components, or other renderable elements. Please ensure your file has content to convert.'
      });
    }
    
    // Get images if any - collect all node IDs recursively
    let images = {};
    try {
      // Collect all node IDs recursively for image fetching
      const allNodeIds = new Set();
      
      function collectNodeIds(node) {
        if (node && node.id) {
          allNodeIds.add(node.id);
        }
        if (node && node.children) {
          node.children.forEach(collectNodeIds);
        }
      }
      
      nodesToProcess.forEach(collectNodeIds);
      
      if (allNodeIds.size > 0) {
        console.log(`Fetching images for ${allNodeIds.size} nodes`);
        
        // Use direct fetch instead of figmaApi.getImages to avoid potential issues
        const imageUrl = `https://api.figma.com/v1/images/${fileKey}`;
        const nodeIdsArray = Array.from(allNodeIds);
        console.log('Node IDs for image fetching:', nodeIdsArray);
        
        const imageParams = new URLSearchParams({
          ids: nodeIdsArray.join(','),
          format: 'png',
          scale: '1' // Reduce scale to avoid potential size limits
        });
        
        console.log('Image fetch URL:', `${imageUrl}?${imageParams}`);
        
        const imageResponse = await fetch(`${imageUrl}?${imageParams}`, {
          headers: {
            'X-Figma-Token': FIGMA_ACCESS_TOKEN
          }
        });
        
        if (imageResponse.ok) {
          const imageData = await imageResponse.json();
          console.log('Image API Response:', imageData);
          if (imageData && imageData.images) {
            images = imageData.images;
            console.log(`Successfully fetched ${Object.keys(images).length} images`);
            console.log('Image URLs:', images);
          } else {
            console.log('No images in response or invalid response structure');
          }
        } else {
          const errorText = await imageResponse.text();
          console.warn(`Image fetch failed with status: ${imageResponse.status}`);
          console.warn('Image fetch error response:', errorText);
          console.warn('Image fetch URL:', `${imageUrl}?${imageParams}`);
        }
      }
    } catch (imageError) {
      console.warn('Could not fetch images:', imageError.message);
      console.warn('Image error details:', imageError);
    }
    
    // Generate font imports
    const { fontImports, fontFaces } = generateFontImports(nodesToProcess);
    
    // Debug: Log text nodes to understand structure
    function logTextNodes(node, depth = 0) {
      const indent = '  '.repeat(depth);
      if (node.type === 'TEXT') {
        console.log(`${indent}TEXT NODE:`, {
          id: node.id,
          characters: node.characters,
          fills: node.fills,
          style: node.style,
          styleOverrideTable: node.styleOverrideTable
        });
      }
      if (node.children) {
        node.children.forEach(child => logTextNodes(child, depth + 1));
      }
    }
    
    console.log('=== DEBUGGING TEXT NODES ===');
    nodesToProcess.forEach(node => logTextNodes(node));
    console.log('=== END TEXT NODE DEBUG ===');
    
    // Use enhanced rendering engine
    const renderer = new FigmaRenderer();
    const fullHtml = renderer.generateCompleteHTML(nodesToProcess, fileResponse.data.name, images);
    
    res.json({
      success: true,
      html: fullHtml,
      fileName: fileResponse.data.name,
      nodeCount: nodesToProcess.length
    });
    
  } catch (error) {
    console.error('Error generating from Figma:', error);
    
    // Provide specific error messages based on error type
    let errorMessage = 'Failed to generate code from Figma';
    let statusCode = 500;
    
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      errorMessage = 'Network connection error';
      statusCode = 503;
    } else if (error.message.includes('timeout')) {
      errorMessage = 'Request timeout';
      statusCode = 408;
    } else if (error.message.includes('JSON')) {
      errorMessage = 'Invalid response format';
      statusCode = 502;
    }
    
    res.status(statusCode).json({ 
      error: errorMessage,
      details: error.message,
      timestamp: new Date().toISOString()
    });
  }
};