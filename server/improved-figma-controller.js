// Improved Figma to HTML conversion with better responsive design
const fetch = require('node-fetch');

// Enhanced node to HTML conversion with responsive design principles
function improvedNodeToHtml(node, depth = 0, parentBounds = null, images = {}, isRoot = false) {
  const indent = '  '.repeat(depth);
  let html = '';
  let classes = [];
  let inlineStyles = [];
  
  // Skip invisible nodes
  if (node.visible === false) return '';
  
  // Determine layout approach based on node type and position
  const isContainer = ['FRAME', 'GROUP', 'COMPONENT', 'INSTANCE', 'COMPONENT_SET'].includes(node.type);
  const isText = node.type === 'TEXT';
  
  // For root containers, use responsive grid/flexbox instead of absolute positioning
  if (isRoot || (isContainer && depth <= 1)) {
    classes.push('w-full', 'min-h-screen', 'relative');
    
    // Use flexbox for better layout
    if (node.children && node.children.length > 1) {
      classes.push('flex', 'flex-col', 'items-center', 'justify-center');
    }
  } else {
    // For nested elements, use relative positioning when possible
    const useAbsolute = shouldUseAbsolutePositioning(node, parentBounds);
    
    if (useAbsolute && node.absoluteBoundingBox && parentBounds) {
      classes.push('absolute');
      const { x, y, width, height } = node.absoluteBoundingBox;
      const relativeX = x - parentBounds.x;
      const relativeY = y - parentBounds.y;
      
      // Convert to responsive units when possible
      const responsiveWidth = convertToResponsiveUnit(width, parentBounds.width);
      const responsiveHeight = convertToResponsiveUnit(height, parentBounds.height);
      
      inlineStyles.push(`left: ${Math.round(relativeX)}px`);
      inlineStyles.push(`top: ${Math.round(relativeY)}px`);
      inlineStyles.push(`width: ${responsiveWidth}`);
      inlineStyles.push(`height: ${responsiveHeight}`);
    } else {
      classes.push('relative', 'mb-4');
      
      // Use responsive width classes
      if (node.absoluteBoundingBox) {
        const widthClass = getResponsiveWidthClass(node.absoluteBoundingBox.width);
        if (widthClass) classes.push(widthClass);
      }
    }
  }
  
  // Handle different node types with improved styling
  switch (node.type) {
    case 'FRAME':
    case 'GROUP':
    case 'COMPONENT':
    case 'INSTANCE':
    case 'COMPONENT_SET':
      // Enhanced container styling
      const bgCSS = generateImprovedBackgroundCSS(node);
      if (bgCSS.classes.length > 0) classes.push(...bgCSS.classes);
      if (bgCSS.styles.length > 0) inlineStyles.push(...bgCSS.styles);
      
      const borderCSS = generateImprovedBorderCSS(node);
      if (borderCSS.classes.length > 0) classes.push(...borderCSS.classes);
      if (borderCSS.styles.length > 0) inlineStyles.push(...borderCSS.styles);
      
      // Handle shadows with Tailwind classes when possible
      const shadowClass = getShadowClass(node.effects);
      if (shadowClass) classes.push(shadowClass);
      
      // Handle overflow
      if (node.clipsContent) {
        classes.push('overflow-hidden');
      }
      
      // Add padding for better spacing
      if (depth <= 2) {
        classes.push('p-4', 'md:p-8');
      }
      
      html += `${indent}<div class="${classes.join(' ')}"${inlineStyles.length > 0 ? ` style="${inlineStyles.join('; ')}"` : ''}>`;
      
      // Process children with improved layout
      if (node.children && node.children.length > 0) {
        // Group children by type for better layout
        const textNodes = node.children.filter(child => child.type === 'TEXT');
        const containerNodes = node.children.filter(child => child.type !== 'TEXT');
        
        // Process text nodes first
        for (const child of textNodes) {
          html += '\n' + improvedNodeToHtml(child, depth + 1, node.absoluteBoundingBox, images);
        }
        
        // Then process container nodes
        for (const child of containerNodes) {
          html += '\n' + improvedNodeToHtml(child, depth + 1, node.absoluteBoundingBox, images);
        }
      }
      
      html += `\n${indent}</div>`;
      break;
    
    case 'TEXT':
      const typography = extractImprovedTypography(node);
      classes.push(...typography.classes);
      
      // Text color with Tailwind classes
      const textColorClass = getTextColorClass(node.fills);
      if (textColorClass) classes.push(textColorClass);
      
      // Responsive text sizing
      const responsiveTextClass = getResponsiveTextClass(typography.fontSize);
      if (responsiveTextClass) classes.push(responsiveTextClass);
      
      // Text alignment
      const alignmentClass = getTextAlignmentClass(node.style?.textAlignHorizontal);
      if (alignmentClass) classes.push(alignmentClass);
      
      html += `${indent}<${typography.tag} class="${classes.join(' ')}"${inlineStyles.length > 0 ? ` style="${inlineStyles.join('; ')}"` : ''}>`;
      html += node.characters || '';
      html += `</${typography.tag}>`;
      break;
    
    case 'RECTANGLE':
    case 'ELLIPSE':
    case 'POLYGON':
      // Handle shapes as decorative elements
      const shapeCSS = generateShapeCSS(node);
      classes.push(...shapeCSS.classes);
      inlineStyles.push(...shapeCSS.styles);
      
      html += `${indent}<div class="${classes.join(' ')}"${inlineStyles.length > 0 ? ` style="${inlineStyles.join('; ')}"` : ''}></div>`;
      break;
    
    default:
      // Handle other node types as generic containers
      html += `${indent}<div class="${classes.join(' ')}"${inlineStyles.length > 0 ? ` style="${inlineStyles.join('; ')}"` : ''}></div>`;
  }
  
  return html;
}

// Helper functions for improved responsive design
function shouldUseAbsolutePositioning(node, parentBounds) {
  if (!node.absoluteBoundingBox || !parentBounds) return false;
  
  // Use absolute positioning for overlapping elements or precise positioning
  const { x, y } = node.absoluteBoundingBox;
  const relativeX = x - parentBounds.x;
  const relativeY = y - parentBounds.y;
  
  // If element is positioned in a way that suggests intentional overlap or precise placement
  return relativeX > 0 && relativeY > 0 && (relativeX % 10 !== 0 || relativeY % 10 !== 0);
}

function convertToResponsiveUnit(pixels, parentSize) {
  if (!parentSize || parentSize === 0) return `${Math.round(pixels)}px`;
  
  const percentage = (pixels / parentSize) * 100;
  
  // Use percentage for widths that are significant portions of parent
  if (percentage > 20 && percentage < 95) {
    return `${Math.round(percentage)}%`;
  }
  
  // Use rem for smaller elements
  if (pixels < 100) {
    return `${(pixels / 16).toFixed(1)}rem`;
  }
  
  return `${Math.round(pixels)}px`;
}

function getResponsiveWidthClass(width) {
  if (width >= 1200) return 'w-full';
  if (width >= 800) return 'w-4/5';
  if (width >= 600) return 'w-3/4';
  if (width >= 400) return 'w-1/2';
  if (width >= 200) return 'w-1/3';
  return 'w-auto';
}

function generateImprovedBackgroundCSS(node) {
  const result = { classes: [], styles: [] };
  
  if (!node.fills || node.fills.length === 0) return result;
  
  const fill = node.fills[0];
  
  if (fill.type === 'SOLID') {
    const color = extractColor(fill);
    // Try to use Tailwind color classes for common colors
    const tailwindClass = getTailwindBackgroundClass(color);
    if (tailwindClass) {
      result.classes.push(tailwindClass);
    } else {
      result.styles.push(`background-color: ${color}`);
    }
  } else if (fill.type === 'GRADIENT_LINEAR') {
    const gradient = extractGradient(fill);
    result.styles.push(`background: ${gradient}`);
  }
  
  return result;
}

function generateImprovedBorderCSS(node) {
  const result = { classes: [], styles: [] };
  
  if (node.cornerRadius) {
    const radiusClass = getBorderRadiusClass(node.cornerRadius);
    if (radiusClass) {
      result.classes.push(radiusClass);
    } else {
      result.styles.push(`border-radius: ${node.cornerRadius}px`);
    }
  }
  
  if (node.strokes && node.strokes.length > 0) {
    const stroke = node.strokes[0];
    const strokeWidth = node.strokeWeight || 1;
    const strokeColor = extractColor(stroke);
    
    const borderClass = getBorderClass(strokeWidth);
    if (borderClass) result.classes.push(borderClass);
    
    result.styles.push(`border-color: ${strokeColor}`);
  }
  
  return result;
}

function extractImprovedTypography(node) {
  const style = node.style || {};
  const fontSize = style.fontSize || 16;
  const fontWeight = style.fontWeight || 400;
  const fontFamily = style.fontFamily || 'Inter';
  
  // Determine appropriate HTML tag
  let tag = 'span';
  if (fontSize >= 32) tag = 'h1';
  else if (fontSize >= 24) tag = 'h2';
  else if (fontSize >= 20) tag = 'h3';
  else if (fontSize >= 18) tag = 'h4';
  else if (fontSize >= 16) tag = 'p';
  
  const classes = [];
  
  // Font weight classes
  const weightClass = getFontWeightClass(fontWeight);
  if (weightClass) classes.push(weightClass);
  
  // Font family classes
  const familyClass = getFontFamilyClass(fontFamily);
  if (familyClass) classes.push(familyClass);
  
  return {
    tag,
    classes,
    fontSize,
    fontWeight,
    fontFamily
  };
}

// Utility functions for Tailwind class mapping
function getTailwindBackgroundClass(color) {
  const colorMap = {
    '#ffffff': 'bg-white',
    '#000000': 'bg-black',
    '#ef4444': 'bg-red-500',
    '#3b82f6': 'bg-blue-500',
    '#10b981': 'bg-green-500',
    '#f59e0b': 'bg-yellow-500',
    '#8b5cf6': 'bg-purple-500',
    '#ec4899': 'bg-pink-500',
    '#6b7280': 'bg-gray-500'
  };
  
  return colorMap[color.toLowerCase()] || null;
}

function getBorderRadiusClass(radius) {
  if (radius >= 50) return 'rounded-full';
  if (radius >= 24) return 'rounded-3xl';
  if (radius >= 16) return 'rounded-2xl';
  if (radius >= 12) return 'rounded-xl';
  if (radius >= 8) return 'rounded-lg';
  if (radius >= 4) return 'rounded';
  return null;
}

function getFontWeightClass(weight) {
  if (weight >= 800) return 'font-black';
  if (weight >= 700) return 'font-bold';
  if (weight >= 600) return 'font-semibold';
  if (weight >= 500) return 'font-medium';
  if (weight >= 400) return 'font-normal';
  if (weight >= 300) return 'font-light';
  return 'font-thin';
}

function getResponsiveTextClass(fontSize) {
  if (fontSize >= 48) return 'text-4xl md:text-6xl';
  if (fontSize >= 36) return 'text-3xl md:text-5xl';
  if (fontSize >= 24) return 'text-2xl md:text-4xl';
  if (fontSize >= 20) return 'text-xl md:text-3xl';
  if (fontSize >= 18) return 'text-lg md:text-2xl';
  if (fontSize >= 16) return 'text-base md:text-xl';
  return 'text-sm md:text-base';
}

function getTextAlignmentClass(alignment) {
  switch (alignment) {
    case 'LEFT': return 'text-left';
    case 'CENTER': return 'text-center';
    case 'RIGHT': return 'text-right';
    case 'JUSTIFIED': return 'text-justify';
    default: return 'text-left';
  }
}

// Export the improved function
module.exports = {
  improvedNodeToHtml,
  shouldUseAbsolutePositioning,
  convertToResponsiveUnit,
  getResponsiveWidthClass,
  generateImprovedBackgroundCSS,
  generateImprovedBorderCSS,
  extractImprovedTypography
};

// Helper functions that need to be imported from the original controller
function extractColor(fill) {
  if (!fill || !fill.color) return '#000000';
  const { r, g, b, a } = fill.color;
  return rgbToHex(Math.round(r * 255), Math.round(g * 255), Math.round(b * 255), a);
}

function extractGradient(fill) {
  if (!fill.gradientStops) return 'linear-gradient(90deg, #000000, #ffffff)';
  
  const stops = fill.gradientStops.map(stop => {
    const color = extractColor({ color: stop.color });
    return `${color} ${Math.round(stop.position * 100)}%`;
  }).join(', ');
  
  return `linear-gradient(90deg, ${stops})`;
}

function rgbToHex(r, g, b, a = 1) {
  const toHex = (n) => {
    const hex = Math.max(0, Math.min(255, Math.round(n))).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  
  if (a < 1) {
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function getShadowClass(effects) {
  if (!effects || effects.length === 0) return null;
  
  const dropShadow = effects.find(effect => effect.type === 'DROP_SHADOW' && effect.visible !== false);
  if (!dropShadow) return null;
  
  // Map common shadow values to Tailwind classes
  const { offset, radius, color } = dropShadow;
  if (offset && offset.x === 0 && offset.y === 1 && radius <= 3) return 'shadow-sm';
  if (offset && offset.x === 0 && offset.y === 1 && radius <= 6) return 'shadow';
  if (offset && offset.x === 0 && offset.y === 4 && radius <= 15) return 'shadow-md';
  if (offset && offset.x === 0 && offset.y === 10 && radius <= 25) return 'shadow-lg';
  if (offset && offset.x === 0 && offset.y === 20 && radius <= 40) return 'shadow-xl';
  
  return 'shadow';
}

function getTextColorClass(fills) {
  if (!fills || fills.length === 0) return null;
  
  const fill = fills[0];
  if (fill.type !== 'SOLID') return null;
  
  const color = extractColor(fill);
  const colorMap = {
    '#ffffff': 'text-white',
    '#000000': 'text-black',
    '#374151': 'text-gray-700',
    '#6b7280': 'text-gray-500',
    '#9ca3af': 'text-gray-400',
    '#ef4444': 'text-red-500',
    '#3b82f6': 'text-blue-500',
    '#10b981': 'text-green-500'
  };
  
  return colorMap[color.toLowerCase()] || null;
}

function getBorderClass(strokeWidth) {
  if (strokeWidth <= 1) return 'border';
  if (strokeWidth <= 2) return 'border-2';
  if (strokeWidth <= 4) return 'border-4';
  if (strokeWidth <= 8) return 'border-8';
  return 'border';
}

function getFontFamilyClass(fontFamily) {
  const familyMap = {
    'Inter': 'font-sans',
    'Roboto': 'font-sans',
    'Arial': 'font-sans',
    'Helvetica': 'font-sans',
    'Times': 'font-serif',
    'Georgia': 'font-serif',
    'Courier': 'font-mono',
    'Monaco': 'font-mono'
  };
  
  return familyMap[fontFamily] || 'font-sans';
}

function generateShapeCSS(node) {
  const result = { classes: [], styles: [] };
  
  // Background
  const bgCSS = generateImprovedBackgroundCSS(node);
  result.classes.push(...bgCSS.classes);
  result.styles.push(...bgCSS.styles);
  
  // Border
  const borderCSS = generateImprovedBorderCSS(node);
  result.classes.push(...borderCSS.classes);
  result.styles.push(...borderCSS.styles);
  
  // Special shape handling
  if (node.type === 'ELLIPSE') {
    result.classes.push('rounded-full');
  }
  
  return result;
}