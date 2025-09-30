// High-Fidelity Figma-to-HTML Renderer
// Advanced system for pixel-perfect conversion of Figma designs to HTML

class FigmaRenderer {
  constructor() {
    this.supportedNodeTypes = [
      'RECTANGLE', 'TEXT', 'FRAME', 'SECTION', 'GROUP', 'COMPONENT', 'INSTANCE', 
      'ELLIPSE', 'POLYGON', 'VECTOR', 'IMAGE', 'COMPONENT_SET', 'LINE', 
      'BOOLEAN_OPERATION', 'REGULAR_POLYGON'
    ];
  }
  
  // Test function for image extraction debugging
  testImageExtraction() {
    console.log('\n=== TESTING IMAGE EXTRACTION ===');
    
    // Mock image nodes with different scenarios
    const mockImageNodes = [
      {
        id: 'image-node-1',
        type: 'IMAGE',
        absoluteBoundingBox: { x: 100, y: 100, width: 200, height: 150 },
        fills: [{
          type: 'IMAGE',
          imageRef: 'image-ref-123',
          scaleMode: 'FILL'
        }]
      },
      {
        id: 'rectangle-with-image',
        type: 'RECTANGLE', 
        absoluteBoundingBox: { x: 300, y: 100, width: 200, height: 150 },
        fills: [{
          type: 'IMAGE',
          imageRef: 'image-ref-456',
          scaleMode: 'FIT'
        }]
      }
    ];
    
    // Mock images object (what would come from Figma API)
    const mockImages = {
      'image-node-1': 'https://example.com/image1.png',
      'rectangle-with-image': 'https://example.com/image2.png',
      'image-ref-123': 'https://example.com/ref-image1.png',
      'image-ref-456': 'https://example.com/ref-image2.png'
    };
    
    mockImageNodes.forEach(node => {
      console.log(`\n--- Processing mock image node: ${node.id} (${node.type}) ---`);
      console.log('Node fills:', JSON.stringify(node.fills, null, 2));
      console.log('Available images:', JSON.stringify(mockImages, null, 2));
      
      if (node.type === 'IMAGE') {
        const html = this.renderImage(node, 0, null, mockImages);
        console.log('Generated HTML:', html);
      } else {
        const html = this.renderRectangle(node, 0, null, mockImages);
        console.log('Generated HTML:', html);
      }
      console.log('='.repeat(50));
    });
    
    console.log('=== END IMAGE EXTRACTION TEST ===\n');
  }
  
  // Test function to demonstrate text color extraction debugging
  testTextColorExtraction() {
    console.log('\n=== TESTING TEXT COLOR EXTRACTION ===');
    
    // Mock text nodes with different color scenarios
    const mockTextNodes = [
      {
        id: 'navbar-text-1',
        type: 'TEXT',
        characters: 'Home',
        fills: [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 1, visible: true }], // White text
        style: {}
      },
      {
        id: 'navbar-text-2', 
        type: 'TEXT',
        characters: 'About',
        fills: [], // No fills
        style: {
          fills: [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 1, visible: true }] // White in style
        }
      },
      {
        id: 'navbar-text-3',
        type: 'TEXT', 
        characters: 'Contact',
        fills: [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 }, opacity: 1, visible: false }], // Invisible black
        style: {},
        styleOverrideTable: {
          '0': { fills: [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 1, visible: true }] } // White in override
        }
      }
    ];
    
    mockTextNodes.forEach(node => {
      console.log(`\n--- Processing mock node: ${node.characters} ---`);
      const styles = this.generateAdvancedTypographyCSS(node);
      console.log(`Generated styles: ${styles}`);
      console.log('='.repeat(50));
    });
    
    console.log('=== END TEXT COLOR EXTRACTION TEST ===\n');
  }

  // Main rendering function with enhanced node processing
  renderNode(node, depth = 0, parentBounds = null, images = {}) {
    if (!node || node.visible === false) return '';
    
    const renderer = this.getNodeRenderer(node.type);
    if (!renderer) {
      console.warn(`Unsupported node type: ${node.type}`);
      return this.renderUnsupportedNode(node, depth);
    }
    
    return renderer.call(this, node, depth, parentBounds, images);
  }

  // Enhanced node renderer mapping
  getNodeRenderer(nodeType) {
    const renderers = {
      'RECTANGLE': this.renderRectangle,
      'TEXT': this.renderText,
      'FRAME': this.renderFrame,
      'SECTION': this.renderSection,
      'GROUP': this.renderGroup,
      'COMPONENT': this.renderComponent,
      'INSTANCE': this.renderInstance,
      'ELLIPSE': this.renderEllipse,
      'POLYGON': this.renderPolygon,
      'VECTOR': this.renderVector,
      'IMAGE': this.renderImage,
      'COMPONENT_SET': this.renderComponentSet,
      'LINE': this.renderLine,
      'BOOLEAN_OPERATION': this.renderBooleanOperation,
      'REGULAR_POLYGON': this.renderRegularPolygon
    };
    
    return renderers[nodeType];
  }

  // Button detection logic
  isButtonNode(node) {
    // Check node name for button keywords
    const buttonKeywords = ['button', 'btn', 'cta', 'submit', 'action', 'click', 'press'];
    const nodeName = (node.name || '').toLowerCase();
    
    if (buttonKeywords.some(keyword => nodeName.includes(keyword))) {
      return true;
    }
    
    // Check if node has text children with button-like content
    if (node.children) {
      const hasButtonText = node.children.some(child => {
        if (child.type === 'TEXT' && child.characters) {
          const text = child.characters.toLowerCase();
          return buttonKeywords.some(keyword => text.includes(keyword)) ||
                 ['continue', 'confirm', 'cancel', 'save', 'delete', 'edit', 'add', 'remove', 'login', 'signup', 'register', 'download', 'upload', 'send', 'submit', 'next', 'previous', 'back', 'forward', 'start', 'stop', 'play', 'pause'].includes(text);
        }
        return false;
      });
      
      if (hasButtonText) {
        return true;
      }
    }
    
    // Check if it's a rectangle with specific styling that looks like a button
    if (node.type === 'RECTANGLE' && node.fills && node.cornerRadius) {
      const hasBackground = node.fills.some(fill => fill.type === 'SOLID' && fill.visible !== false);
      const hasRoundedCorners = node.cornerRadius > 0;
      const hasReasonableSize = node.absoluteBoundingBox && 
                               node.absoluteBoundingBox.width >= 60 && 
                               node.absoluteBoundingBox.height >= 30 &&
                               node.absoluteBoundingBox.width <= 400 &&
                               node.absoluteBoundingBox.height <= 80;
      
      return hasBackground && hasRoundedCorners && hasReasonableSize;
    }
    
    return false;
  }

  // Enhanced Rectangle renderer with button detection
  renderRectangle(node, depth, parentBounds, images) {
    const indent = '  '.repeat(depth);
    const { styles, classes } = this.generateNodeStyles(node, parentBounds);
    const backgroundCSS = this.generateBackgroundCSS(node, images);
    const borderCSS = this.generateBorderCSS(node);
    const shadowCSS = this.generateShadowCSS(node);
    const borderRadiusCSS = this.generateBorderRadiusCSS(node);
    const opacityCSS = this.generateOpacityCSS(node);
    
    // Check if this should be rendered as a button
    const isButton = this.isButtonNode(node);
    
    if (isButton) {
      classes.push('figma-button');
      
      // Enhanced button text color extraction with Tailwind support
      let buttonTextColor = null;
      let buttonTailwindClass = null;
      
      console.log(`\n=== ENHANCED BUTTON TEXT COLOR EXTRACTION ===`);
      console.log(`Button node ID: ${node.id}`);
      console.log(`Button node name: ${node.name}`);
      
      // Helper function to convert color to hex and Tailwind class
      const convertToTailwindColor = (colorObj, opacity = 1) => {
        const { r, g, b } = colorObj;
        const red = Math.round(r * 255);
        const green = Math.round(g * 255);
        const blue = Math.round(b * 255);
        
        const hex = `#${red.toString(16).padStart(2, '0')}${green.toString(16).padStart(2, '0')}${blue.toString(16).padStart(2, '0')}`.toUpperCase();
        const cssColor = opacity < 1 ? `rgba(${red}, ${green}, ${blue}, ${opacity})` : `rgb(${red}, ${green}, ${blue})`;
        const tailwindClass = `text-[${hex}]`;
        
        return { cssColor, hex, tailwindClass };
      };
      
      const extractTextColorFromChildren = (parentNode) => {
        if (!parentNode.children) return null;
        
        for (const child of parentNode.children) {
          console.log(`Checking child: ${child.name} (type: ${child.type})`);
          
          if (child.type === 'TEXT') {
            console.log('Found TEXT child:', child.name);
            console.log('Text content:', child.characters ? child.characters.substring(0, 30) : 'N/A');
            
            // Method 1: Direct fills (PRIMARY)
            if (child.fills && Array.isArray(child.fills) && child.fills.length > 0) {
              console.log('Method 1: Checking child.fills:', child.fills.length, 'items');
              const textFill = child.fills.find(fill => fill.type === 'SOLID' && fill.color && fill.visible !== false);
              if (textFill && textFill.color) {
                const opacity = textFill.opacity !== undefined ? textFill.opacity : 1;
                const result = convertToTailwindColor(textFill.color, opacity);
                console.log('✅ Extracted text color from child fills:', result.hex, '->', result.tailwindClass);
                return result;
              }
            }
            
            // Method 2: Style override table (FALLBACK 1) - Higher priority than style.fills
            if (child.styleOverrideTable && typeof child.styleOverrideTable === 'object') {
              console.log('Method 2: Checking child styleOverrideTable...');
              for (const [key, override] of Object.entries(child.styleOverrideTable)) {
                if (override.fills && Array.isArray(override.fills)) {
                  const textFill = override.fills.find(fill => fill.type === 'SOLID' && fill.color && fill.visible !== false);
                  if (textFill && textFill.color) {
                    const opacity = textFill.opacity !== undefined ? textFill.opacity : 1;
                    const result = convertToTailwindColor(textFill.color, opacity);
                    console.log('✅ Extracted text color from child styleOverrideTable:', result.hex, '->', result.tailwindClass);
                    return result;
                  }
                }
              }
            }
            
            // Method 3: Style fills (FALLBACK 2)
            if (child.style && child.style.fills && Array.isArray(child.style.fills)) {
              console.log('Method 3: Checking child.style.fills:', child.style.fills.length, 'items');
              const textFill = child.style.fills.find(fill => fill.type === 'SOLID' && fill.color && fill.visible !== false);
              if (textFill && textFill.color) {
                const opacity = textFill.opacity !== undefined ? textFill.opacity : 1;
                const result = convertToTailwindColor(textFill.color, opacity);
                console.log('✅ Extracted text color from child style fills:', result.hex, '->', result.tailwindClass);
                return result;
              }
            }
            
            console.log('❌ No color found in TEXT child');
          }
          
          // Recursively check nested children
          const nestedColor = extractTextColorFromChildren(child);
          if (nestedColor) return nestedColor;
        }
        
        return null;
      };
      
      const buttonTextColorResult = extractTextColorFromChildren(node);
      if (buttonTextColorResult) {
        buttonTextColor = buttonTextColorResult.cssColor;
        buttonTailwindClass = buttonTextColorResult.tailwindClass;
        classes.push(buttonTailwindClass);
        console.log('🎨 Applied button text color:', buttonTextColor);
        console.log('🎨 Added Tailwind class:', buttonTailwindClass);
      } else {
        console.log('⚠️ CRITICAL: No text color found for button - text may appear black!');
      }
      
      console.log('=== END BUTTON TEXT COLOR EXTRACTION ===\n');
      
      // Add important declarations to override client CSS
      const buttonStyles = [
        ...styles,
        backgroundCSS,
        borderCSS,
        shadowCSS,
        borderRadiusCSS,
        opacityCSS,
        'cursor: pointer !important',
        'border: none !important',
        'outline: none !important',
        // Apply extracted text color to button if found
        buttonTextColor ? `color: ${buttonTextColor} !important` : null
      ].filter(Boolean).join('; ');
      
      const allClasses = classes.join(' ');
      const childrenHtml = this.renderChildren(node, depth + 1, node.absoluteBoundingBox, images);
      
      return `${indent}<button class="${allClasses}" style="${buttonStyles}" onclick="console.log('Button clicked')">${childrenHtml}</button>`;
    } else {
      classes.push('figma-rectangle');
      
      const allStyles = [...styles, backgroundCSS, borderCSS, shadowCSS, borderRadiusCSS, opacityCSS]
        .filter(Boolean).join('; ');
      const allClasses = classes.join(' ');
      
      return `${indent}<div class="${allClasses}" style="${allStyles}">${this.renderChildren(node, depth + 1, node.absoluteBoundingBox, images)}</div>`;
    }
  }

  // Enhanced Text renderer with precise typography
  renderText(node, depth, parentBounds, images) {
    const indent = '  '.repeat(depth);
    const { styles, classes } = this.generateNodeStyles(node, parentBounds);
    const typographyResult = this.generateAdvancedTypographyCSS(node);
    const textContent = this.extractTextContent(node);
    const opacityCSS = this.generateOpacityCSS(node);
    
    classes.push('figma-text');
    
    // Add typography classes (Tailwind color classes)
    if (typographyResult.classes && typographyResult.classes.length > 0) {
      classes.push(...typographyResult.classes);
    }
    
    const allStyles = [...styles, typographyResult.styles, opacityCSS].filter(Boolean).join('; ');
    const allClasses = classes.join(' ');
    
    const tag = this.getTextTag(node);
    return `${indent}<${tag} class="${allClasses}" style="${allStyles}">${textContent}</${tag}>`;
  }

  // Enhanced Frame renderer with auto-layout support
  renderFrame(node, depth, parentBounds, images) {
    const indent = '  '.repeat(depth);
    const { styles, classes } = this.generateNodeStyles(node, parentBounds, true);
    const backgroundCSS = this.generateBackgroundCSS(node, images);
    const borderCSS = this.generateBorderCSS(node);
    const shadowCSS = this.generateShadowCSS(node);
    const borderRadiusCSS = this.generateBorderRadiusCSS(node);
    const autoLayoutCSS = this.generateAutoLayoutCSS(node);
    const opacityCSS = this.generateOpacityCSS(node);
    
    classes.push('figma-frame');
    
    const allStyles = [...styles, backgroundCSS, borderCSS, shadowCSS, borderRadiusCSS, autoLayoutCSS, opacityCSS]
      .filter(Boolean).join('; ');
    const allClasses = classes.join(' ');
    
    return `${indent}<div class="${allClasses}" style="${allStyles}">${this.renderChildren(node, depth + 1, node.absoluteBoundingBox, images)}</div>`;
  }

  // Section renderer
  renderSection(node, depth, parentBounds, images) {
    const indent = '  '.repeat(depth);
    const { styles, classes } = this.generateNodeStyles(node, parentBounds, true);
    const backgroundCSS = this.generateBackgroundCSS(node, images);
    const borderCSS = this.generateBorderCSS(node);
    const shadowCSS = this.generateShadowCSS(node);
    const borderRadiusCSS = this.generateBorderRadiusCSS(node);
    const autoLayoutCSS = this.generateAutoLayoutCSS(node);
    const opacityCSS = this.generateOpacityCSS(node);
    
    classes.push('figma-section');
    
    const allStyles = [...styles, backgroundCSS, borderCSS, shadowCSS, borderRadiusCSS, autoLayoutCSS, opacityCSS]
      .filter(Boolean).join('; ');
    const allClasses = classes.join(' ');
    
    return `${indent}<section class="${allClasses}" style="${allStyles}">${this.renderChildren(node, depth + 1, node.absoluteBoundingBox, images)}</section>`;
  }

  // Enhanced Group renderer
  renderGroup(node, depth, parentBounds, images) {
    const indent = '  '.repeat(depth);
    const { styles, classes } = this.generateNodeStyles(node, parentBounds, true);
    const opacityCSS = this.generateOpacityCSS(node);
    
    classes.push('figma-group');
    
    const allStyles = [...styles, opacityCSS].filter(Boolean).join('; ');
    const allClasses = classes.join(' ');
    
    return `${indent}<div class="${allClasses}" style="${allStyles}">${this.renderChildren(node, depth + 1, node.absoluteBoundingBox, images)}</div>`;
  }

  // Component renderer
  renderComponent(node, depth, parentBounds, images) {
    return this.renderFrame(node, depth, parentBounds, images);
  }

  // Instance renderer
  renderInstance(node, depth, parentBounds, images) {
    return this.renderFrame(node, depth, parentBounds, images);
  }

  // Component Set renderer
  renderComponentSet(node, depth, parentBounds, images) {
    return this.renderFrame(node, depth, parentBounds, images);
  }

  // Enhanced Ellipse renderer
  renderEllipse(node, depth, parentBounds, images) {
    const indent = '  '.repeat(depth);
    const { styles, classes } = this.generateNodeStyles(node, parentBounds);
    const backgroundCSS = this.generateBackgroundCSS(node, images);
    const borderCSS = this.generateBorderCSS(node);
    const shadowCSS = this.generateShadowCSS(node);
    const opacityCSS = this.generateOpacityCSS(node);
    
    classes.push('figma-ellipse');
    styles.push('border-radius: 50%');
    
    const allStyles = [...styles, backgroundCSS, borderCSS, shadowCSS, opacityCSS]
      .filter(Boolean).join('; ');
    const allClasses = classes.join(' ');
    
    return `${indent}<div class="${allClasses}" style="${allStyles}">${this.renderChildren(node, depth + 1, node.absoluteBoundingBox, images)}</div>`;
  }

  // Enhanced Image renderer
  renderImage(node, depth, parentBounds, images) {
    const indent = '  '.repeat(depth);
    const { styles, classes } = this.generateNodeStyles(node, parentBounds);
    const borderRadiusCSS = this.generateBorderRadiusCSS(node);
    const shadowCSS = this.generateShadowCSS(node);
    const opacityCSS = this.generateOpacityCSS(node);
    
    classes.push('figma-image');
    
    // Get image URL from images object
    const imageUrl = images[node.id];
    if (imageUrl) {
      styles.push(`background-image: url('${imageUrl}')`);
      styles.push('background-size: cover');
      styles.push('background-position: center');
      styles.push('background-repeat: no-repeat');
    }
    
    const allStyles = [...styles, borderRadiusCSS, shadowCSS, opacityCSS]
      .filter(Boolean).join('; ');
    const allClasses = classes.join(' ');
    
    return `${indent}<div class="${allClasses}" style="${allStyles}"></div>`;
  }

  // Enhanced Polygon renderer
  renderPolygon(node, depth, parentBounds, images) {
    const indent = '  '.repeat(depth);
    const { styles, classes } = this.generateNodeStyles(node, parentBounds);
    const backgroundCSS = this.generateBackgroundCSS(node, images);
    const borderCSS = this.generateBorderCSS(node);
    const shadowCSS = this.generateShadowCSS(node);
    const opacityCSS = this.generateOpacityCSS(node);
    
    classes.push('figma-polygon');
    
    const allStyles = [...styles, backgroundCSS, borderCSS, shadowCSS, opacityCSS]
      .filter(Boolean).join('; ');
    const allClasses = classes.join(' ');
    
    return `${indent}<div class="${allClasses}" style="${allStyles}">${this.renderChildren(node, depth + 1, node.absoluteBoundingBox, images)}</div>`;
  }

  // Enhanced Vector renderer
  renderVector(node, depth, parentBounds, images) {
    const indent = '  '.repeat(depth);
    const { styles, classes } = this.generateNodeStyles(node, parentBounds);
    const backgroundCSS = this.generateBackgroundCSS(node, images);
    const borderCSS = this.generateBorderCSS(node);
    const shadowCSS = this.generateShadowCSS(node);
    const opacityCSS = this.generateOpacityCSS(node);
    
    classes.push('figma-vector');
    
    // Try to get vector as image
    const imageUrl = images[node.id];
    if (imageUrl) {
      styles.push(`background-image: url('${imageUrl}')`);
      styles.push('background-size: contain');
      styles.push('background-position: center');
      styles.push('background-repeat: no-repeat');
    }
    
    const allStyles = [...styles, backgroundCSS, borderCSS, shadowCSS, opacityCSS]
      .filter(Boolean).join('; ');
    const allClasses = classes.join(' ');
    
    return `${indent}<div class="${allClasses}" style="${allStyles}"></div>`;
  }

  // Enhanced Line renderer
  renderLine(node, depth, parentBounds, images) {
    const indent = '  '.repeat(depth);
    const { styles, classes } = this.generateNodeStyles(node, parentBounds);
    const borderCSS = this.generateBorderCSS(node);
    const opacityCSS = this.generateOpacityCSS(node);
    
    classes.push('figma-line');
    
    // Lines are typically thin rectangles
    if (node.strokeWeight) {
      const isHorizontal = (node.absoluteBoundingBox?.width || 0) > (node.absoluteBoundingBox?.height || 0);
      if (isHorizontal) {
        styles.push(`height: ${node.strokeWeight}px`);
      } else {
        styles.push(`width: ${node.strokeWeight}px`);
      }
    }
    
    const allStyles = [...styles, borderCSS, opacityCSS].filter(Boolean).join('; ');
    const allClasses = classes.join(' ');
    
    return `${indent}<div class="${allClasses}" style="${allStyles}"></div>`;
  }

  // Boolean Operation renderer
  renderBooleanOperation(node, depth, parentBounds, images) {
    const indent = '  '.repeat(depth);
    const { styles, classes } = this.generateNodeStyles(node, parentBounds);
    const backgroundCSS = this.generateBackgroundCSS(node, images);
    const borderCSS = this.generateBorderCSS(node);
    const shadowCSS = this.generateShadowCSS(node);
    const borderRadiusCSS = this.generateBorderRadiusCSS(node);
    const opacityCSS = this.generateOpacityCSS(node);
    
    classes.push('figma-boolean-operation');
    
    // Try to get as image if available
    const imageUrl = images[node.id];
    if (imageUrl) {
      styles.push(`background-image: url('${imageUrl}')`);
      styles.push('background-size: contain');
      styles.push('background-position: center');
      styles.push('background-repeat: no-repeat');
    }
    
    const allStyles = [...styles, backgroundCSS, borderCSS, shadowCSS, borderRadiusCSS, opacityCSS]
      .filter(Boolean).join('; ');
    const allClasses = classes.join(' ');
    
    return `${indent}<div class="${allClasses}" style="${allStyles}">${this.renderChildren(node, depth + 1, node.absoluteBoundingBox, images)}</div>`;
  }

  // Regular Polygon renderer
  renderRegularPolygon(node, depth, parentBounds, images) {
    const indent = '  '.repeat(depth);
    const { styles, classes } = this.generateNodeStyles(node, parentBounds);
    const backgroundCSS = this.generateBackgroundCSS(node, images);
    const borderCSS = this.generateBorderCSS(node);
    const shadowCSS = this.generateShadowCSS(node);
    const opacityCSS = this.generateOpacityCSS(node);
    
    classes.push('figma-regular-polygon');
    
    // Try to get as image if available
    const imageUrl = images[node.id];
    if (imageUrl) {
      styles.push(`background-image: url('${imageUrl}')`);
      styles.push('background-size: contain');
      styles.push('background-position: center');
      styles.push('background-repeat: no-repeat');
    }
    
    const allStyles = [...styles, backgroundCSS, borderCSS, shadowCSS, opacityCSS]
      .filter(Boolean).join('; ');
    const allClasses = classes.join(' ');
    
    return `${indent}<div class="${allClasses}" style="${allStyles}">${this.renderChildren(node, depth + 1, node.absoluteBoundingBox, images)}</div>`;
  }

  // Fallback for unsupported nodes
  renderUnsupportedNode(node, depth) {
    const indent = '  '.repeat(depth);
    return `${indent}<!-- Unsupported node type: ${node.type} -->`;
  }

  // Enhanced node styles with precise positioning
  generateNodeStyles(node, parentBounds, isContainer = false) {
    const styles = [];
    const classes = [];
    
    if (!node.absoluteBoundingBox) {
      return { styles, classes };
    }
    
    const { x, y, width, height } = node.absoluteBoundingBox;
    
    // Enhanced positioning logic
    if (parentBounds && this.shouldUseAbsolutePositioning(node, parentBounds)) {
      styles.push('position: absolute');
      const relativeX = Math.round(x - parentBounds.x);
      const relativeY = Math.round(y - parentBounds.y);
      
      styles.push(`left: ${relativeX}px`);
      styles.push(`top: ${relativeY}px`);
    } else {
      styles.push('position: relative');
    }
    
    // Precise dimensions
    styles.push(`width: ${Math.round(width)}px`);
    styles.push(`height: ${Math.round(height)}px`);
    
    // Container-specific styles
    if (isContainer) {
      styles.push('overflow: hidden');
    }
    
    // Box-sizing for consistent rendering
    styles.push('box-sizing: border-box');
    
    return { styles, classes };
  }

  // Enhanced positioning logic
  shouldUseAbsolutePositioning(node, parentBounds) {
    if (!parentBounds || !node.absoluteBoundingBox) return false;
    
    // Check if parent has auto-layout
    if (parentBounds.layoutMode) {
      return false; // Use flexbox for auto-layout
    }
    
    // Use absolute positioning for precisely positioned elements
    const { x, y } = node.absoluteBoundingBox;
    const relativeX = x - parentBounds.x;
    const relativeY = y - parentBounds.y;
    
    return relativeX > 5 || relativeY > 5;
  }

  // Enhanced background CSS with comprehensive image support
  generateBackgroundCSS(node, images = {}) {
    if (!node.fills || node.fills.length === 0) return '';
    
    const visibleFills = node.fills.filter(fill => fill.visible !== false);
    if (visibleFills.length === 0) return '';
    
    const fill = visibleFills[0]; // Use the top fill
    
    console.log('\n=== ENHANCED BACKGROUND CSS DEBUG ===');
    console.log('Node ID:', node.id);
    console.log('Node name:', node.name);
    console.log('Fill type:', fill.type);
    console.log('Fill details:', JSON.stringify(fill, null, 2));
    console.log('Available images keys:', Object.keys(images));
    console.log('Images object sample:', Object.keys(images).slice(0, 5).reduce((obj, key) => {
      obj[key] = images[key];
      return obj;
    }, {}));
    
    if (fill.type === 'SOLID' && fill.color) {
      const { r, g, b } = fill.color;
      const opacity = fill.opacity !== undefined ? fill.opacity : 1;
      const result = `background-color: rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${opacity})`;
      console.log('✅ Generated solid background:', result);
      return result;
    }
    
    if (fill.type === 'IMAGE') {
      console.log('\n--- PROCESSING IMAGE FILL ---');
      let imageUrl = null;
      let foundMethod = null;
      
      // Enhanced image resolution with comprehensive fallback chain
      const imageKeys = [
        { key: node.id, label: 'node.id' },
        { key: fill.imageRef, label: 'fill.imageRef' },
        { key: fill.imageHash, label: 'fill.imageHash' },
        { key: fill.id, label: 'fill.id' },
        { key: `${node.id}_image`, label: 'node.id + "_image"' },
        { key: `image_${node.id}`, label: '"image_" + node.id' }
      ];
      
      console.log('Trying image resolution methods:');
      for (const { key, label } of imageKeys) {
        if (key && images[key]) {
          imageUrl = images[key];
          foundMethod = label;
          console.log(`✅ Found image by ${label}: ${key} -> ${imageUrl}`);
          break;
        } else if (key) {
          console.log(`❌ No match for ${label}: ${key}`);
        } else {
          console.log(`⚠️ ${label} is null/undefined`);
        }
      }
      
      // Additional fallback: try partial key matching
      if (!imageUrl) {
        console.log('\n--- TRYING PARTIAL KEY MATCHING ---');
        const nodeIdStr = String(node.id);
        for (const [imageKey, imageValue] of Object.entries(images)) {
          if (imageKey.includes(nodeIdStr) || nodeIdStr.includes(imageKey)) {
            imageUrl = imageValue;
            foundMethod = `partial match: ${imageKey}`;
            console.log(`✅ Found image by partial match: ${imageKey} -> ${imageUrl}`);
            break;
          }
        }
      }
      
      if (!imageUrl) {
        console.log('\n❌ COMPREHENSIVE IMAGE RESOLUTION FAILED');
        console.log('Attempted keys:');
        imageKeys.forEach(({ key, label }) => {
          console.log(`  - ${label}: ${key} (exists: ${key ? !!images[key] : 'N/A'})`);
        });
        console.log('Available image keys:', Object.keys(images));
        console.log('Node details for debugging:');
        console.log('  - Node ID:', node.id);
        console.log('  - Node name:', node.name);
        console.log('  - Fill imageRef:', fill.imageRef);
        console.log('  - Fill imageHash:', fill.imageHash);
        console.log('  - Fill id:', fill.id);
        console.log('--- END IMAGE RESOLUTION FAILURE ---\n');
      }
      
      if (imageUrl) {
        const scaleMode = fill.scaleMode || 'FILL';
        let backgroundSize = 'cover';
        
        switch (scaleMode) {
          case 'FIT':
            backgroundSize = 'contain';
            break;
          case 'FILL':
            backgroundSize = 'cover';
            break;
          case 'STRETCH':
            backgroundSize = '100% 100%';
            break;
          case 'TILE':
            backgroundSize = 'auto';
            break;
        }
        
        const result = `background-image: url('${imageUrl}'); background-size: ${backgroundSize}; background-position: center; background-repeat: no-repeat`;
        console.log('✅ Generated image background:', result);
        return result;
      }
    }
    
    if (fill.type === 'GRADIENT_LINEAR' && fill.gradientStops) {
      const result = this.generateGradientCSS(fill);
      console.log('✅ Generated linear gradient:', result);
      return result;
    }
    
    if (fill.type === 'GRADIENT_RADIAL' && fill.gradientStops) {
      const result = this.generateRadialGradientCSS(fill);
      console.log('✅ Generated radial gradient:', result);
      return result;
    }
    
    console.log('❌ Unsupported fill type or missing data');
    console.log('=== END BACKGROUND CSS DEBUG ===\n');
    return '';
  }

  // Enhanced border CSS with precise stroke handling
  generateBorderCSS(node) {
    if (!node.strokes || node.strokes.length === 0 || !node.strokeWeight) return '';
    
    const visibleStrokes = node.strokes.filter(stroke => stroke.visible !== false);
    if (visibleStrokes.length === 0) return '';
    
    const stroke = visibleStrokes[0];
    const styles = [];
    
    if (stroke.type === 'SOLID' && stroke.color) {
      const { r, g, b } = stroke.color;
      const opacity = stroke.opacity !== undefined ? stroke.opacity : 1;
      const width = node.strokeWeight || 1;
      
      styles.push(`border: ${width}px solid rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${opacity})`);
      
      // Handle stroke alignment
      if (node.strokeAlign === 'INSIDE') {
        styles.push('box-sizing: border-box');
      } else if (node.strokeAlign === 'OUTSIDE') {
        styles.push('box-sizing: content-box');
      }
    }
    
    return styles.join('; ');
  }

  // Enhanced shadow CSS with multiple effects
  generateShadowCSS(node) {
    if (!node.effects || node.effects.length === 0) return '';
    
    const shadows = node.effects
      .filter(effect => (effect.type === 'DROP_SHADOW' || effect.type === 'INNER_SHADOW') && effect.visible !== false)
      .map(effect => {
        const { r, g, b, a } = effect.color;
        const offsetX = Math.round(effect.offset?.x || 0);
        const offsetY = Math.round(effect.offset?.y || 0);
        const blur = Math.round(effect.radius || 0);
        const spread = Math.round(effect.spread || 0);
        const inset = effect.type === 'INNER_SHADOW' ? 'inset ' : '';
        
        return `${inset}${offsetX}px ${offsetY}px ${blur}px ${spread}px rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a !== undefined ? a : 1})`;
      });
    
    return shadows.length > 0 ? `box-shadow: ${shadows.join(', ')}` : '';
  }

  // NEW: Border radius CSS
  generateBorderRadiusCSS(node) {
    if (!node.cornerRadius && !node.rectangleCornerRadii) return '';
    
    if (node.rectangleCornerRadii) {
      const [tl, tr, br, bl] = node.rectangleCornerRadii;
      return `border-radius: ${tl}px ${tr}px ${br}px ${bl}px`;
    }
    
    if (node.cornerRadius) {
      return `border-radius: ${node.cornerRadius}px`;
    }
    
    return '';
  }

  // NEW: Opacity CSS
  generateOpacityCSS(node) {
    if (node.opacity !== undefined && node.opacity !== 1) {
      return `opacity: ${node.opacity}`;
    }
    return '';
  }

  // NEW: Auto-layout CSS
  generateAutoLayoutCSS(node) {
    if (!node.layoutMode) return '';
    
    const styles = [];
    
    // Set display flex
    styles.push('display: flex');
    
    // Set flex direction
    if (node.layoutMode === 'VERTICAL') {
      styles.push('flex-direction: column');
    } else if (node.layoutMode === 'HORIZONTAL') {
      styles.push('flex-direction: row');
    }
    
    // Set alignment
    if (node.primaryAxisAlignItems) {
      const alignMap = {
        'MIN': 'flex-start',
        'CENTER': 'center',
        'MAX': 'flex-end',
        'SPACE_BETWEEN': 'space-between'
      };
      styles.push(`justify-content: ${alignMap[node.primaryAxisAlignItems] || 'flex-start'}`);
    }
    
    if (node.counterAxisAlignItems) {
      const alignMap = {
        'MIN': 'flex-start',
        'CENTER': 'center',
        'MAX': 'flex-end'
      };
      styles.push(`align-items: ${alignMap[node.counterAxisAlignItems] || 'flex-start'}`);
    }
    
    // Set gap
    if (node.itemSpacing) {
      styles.push(`gap: ${node.itemSpacing}px`);
    }
    
    // Set padding
    if (node.paddingLeft || node.paddingRight || node.paddingTop || node.paddingBottom) {
      const top = node.paddingTop || 0;
      const right = node.paddingRight || 0;
      const bottom = node.paddingBottom || 0;
      const left = node.paddingLeft || 0;
      styles.push(`padding: ${top}px ${right}px ${bottom}px ${left}px`);
    }
    
    return styles.join('; ');
  }

  // Enhanced typography CSS with all text properties
  generateAdvancedTypographyCSS(node) {
    if (!node.style) return '';
    
    const styles = [];
    const { 
      fontSize, fontFamily, fontWeight, textAlignHorizontal, textAlignVertical,
      lineHeightPx, lineHeightPercent, letterSpacing, textDecoration,
      textCase, fontPostScriptName
    } = node.style;
    
    // Get fills from node.fills (not node.style.fills)
    const fills = node.fills;
    
    // Text color extraction from fills - Enhanced debugging
    console.log('\n=== ENHANCED TEXT COLOR DEBUG ===');
    console.log('Node ID:', node.id);
    console.log('Node characters:', JSON.stringify(node.characters));
    console.log('Node type:', node.type);
    console.log('Node fills (raw):', JSON.stringify(fills, null, 2));
    console.log('Node style (raw):', JSON.stringify(node.style, null, 2));
    
    // Check if fills exist in different locations
    console.log('Checking fills in different locations:');
    console.log('- node.fills:', !!node.fills);
    console.log('- node.style.fills:', !!node.style?.fills);
    console.log('- node.styleOverrideTable:', !!node.styleOverrideTable);
    
    // Font size
    if (fontSize) {
      styles.push(`font-size: ${Math.round(fontSize)}px`);
    }
    
    // Font family with fallbacks
    if (fontFamily) {
      const fontStack = this.generateFontStack(fontFamily, fontPostScriptName);
      styles.push(`font-family: ${fontStack}`);
    }
    
    // Font weight
    if (fontWeight) {
      styles.push(`font-weight: ${fontWeight}`);
    }
    
    // Text alignment
    if (textAlignHorizontal) {
      const alignmentMap = {
        'LEFT': 'left',
        'CENTER': 'center',
        'RIGHT': 'right',
        'JUSTIFIED': 'justify'
      };
      styles.push(`text-align: ${alignmentMap[textAlignHorizontal] || 'left'}`);
    }
    
    // Vertical alignment
    if (textAlignVertical) {
      const verticalMap = {
        'TOP': 'flex-start',
        'CENTER': 'center',
        'BOTTOM': 'flex-end'
      };
      styles.push('display: flex');
      styles.push(`align-items: ${verticalMap[textAlignVertical] || 'flex-start'}`);
    }
    
    // Line height
    if (lineHeightPx) {
      styles.push(`line-height: ${Math.round(lineHeightPx)}px`);
    } else if (lineHeightPercent) {
      styles.push(`line-height: ${lineHeightPercent}%`);
    }
    
    // Letter spacing
    if (letterSpacing) {
      styles.push(`letter-spacing: ${letterSpacing}px`);
    }
    
    // Text decoration
    if (textDecoration === 'UNDERLINE') {
      styles.push('text-decoration: underline');
    } else if (textDecoration === 'STRIKETHROUGH') {
      styles.push('text-decoration: line-through');
    }
    
    // Text transform
    if (textCase === 'UPPER') {
      styles.push('text-transform: uppercase');
    } else if (textCase === 'LOWER') {
      styles.push('text-transform: lowercase');
    } else if (textCase === 'TITLE') {
      styles.push('text-transform: capitalize');
    }
    
    // Comprehensive text color extraction with Tailwind class support
    let textColor = null;
    let tailwindColorClass = null;
    let colorSource = 'none';
    
    console.log('\n=== COMPREHENSIVE TEXT COLOR EXTRACTION ===');
    console.log('Node ID:', node.id);
    console.log('Node name:', node.name);
    console.log('Node type:', node.type);
    console.log('Node characters:', node.characters ? node.characters.substring(0, 50) : 'N/A');
    
    // Helper function to convert color to hex and Tailwind class
    const processColor = (colorObj, opacity = 1) => {
      const { r, g, b } = colorObj;
      const red = Math.round(r * 255);
      const green = Math.round(g * 255);
      const blue = Math.round(b * 255);
      
      // Generate hex color
      const hex = `#${red.toString(16).padStart(2, '0')}${green.toString(16).padStart(2, '0')}${blue.toString(16).padStart(2, '0')}`.toUpperCase();
      
      // Generate CSS color
      const cssColor = opacity < 1 ? `rgba(${red}, ${green}, ${blue}, ${opacity})` : `rgb(${red}, ${green}, ${blue})`;
      
      // Generate Tailwind class
      const tailwindClass = `text-[${hex}]`;
      
      console.log(`  Color conversion: RGB(${red}, ${green}, ${blue}) -> ${hex} -> ${tailwindClass}`);
      
      return { cssColor, hex, tailwindClass };
    };
    
    // Method 1: Direct fills array (PRIMARY)
    if (fills && Array.isArray(fills) && fills.length > 0) {
      console.log('Method 1: Checking node.fills:', fills.length, 'items');
      fills.forEach((fill, index) => {
        console.log(`  Fill ${index}:`, {
          type: fill.type,
          visible: fill.visible,
          hasColor: !!fill.color,
          opacity: fill.opacity
        });
      });
      
      const colorFill = fills.find(fill => fill.type === 'SOLID' && fill.color && fill.visible !== false);
      if (colorFill && colorFill.color) {
        const opacity = colorFill.opacity !== undefined ? colorFill.opacity : 1;
        const result = processColor(colorFill.color, opacity);
        textColor = result.cssColor;
        tailwindColorClass = result.tailwindClass;
        colorSource = 'node.fills';
        console.log('✅ Found color in node.fills:', result.hex, '->', result.tailwindClass);
      } else {
        console.log('❌ No valid SOLID color fill in node.fills');
      }
    } else {
      console.log('Method 1: No node.fills or empty array');
    }
    
    // Method 2: Style fills (FALLBACK 1)
    if (!textColor && node.style && node.style.fills && Array.isArray(node.style.fills)) {
      console.log('Method 2: Checking node.style.fills:', node.style.fills.length, 'items');
      const colorFill = node.style.fills.find(fill => fill.type === 'SOLID' && fill.color && fill.visible !== false);
      if (colorFill && colorFill.color) {
        const opacity = colorFill.opacity !== undefined ? colorFill.opacity : 1;
        const result = processColor(colorFill.color, opacity);
        textColor = result.cssColor;
        tailwindColorClass = result.tailwindClass;
        colorSource = 'node.style.fills';
        console.log('✅ Found color in node.style.fills:', result.hex, '->', result.tailwindClass);
      } else {
        console.log('❌ No valid color fill in node.style.fills');
      }
    } else if (!textColor) {
      console.log('Method 2: No node.style.fills available');
    }
    
    // Method 3: Style override table (FALLBACK 2)
    if (!textColor && node.styleOverrideTable && typeof node.styleOverrideTable === 'object') {
      console.log('Method 3: Checking styleOverrideTable...');
      const overrideKeys = Object.keys(node.styleOverrideTable);
      console.log('  Override keys:', overrideKeys);
      
      for (const [key, override] of Object.entries(node.styleOverrideTable)) {
        console.log(`  Checking override ${key}:`, {
          hasFills: !!override.fills,
          fillsLength: override.fills ? override.fills.length : 0
        });
        
        if (override.fills && Array.isArray(override.fills)) {
          const colorFill = override.fills.find(fill => fill.type === 'SOLID' && fill.color && fill.visible !== false);
          if (colorFill && colorFill.color) {
            const opacity = colorFill.opacity !== undefined ? colorFill.opacity : 1;
            const result = processColor(colorFill.color, opacity);
            textColor = result.cssColor;
            tailwindColorClass = result.tailwindClass;
            colorSource = `styleOverrideTable[${key}]`;
            console.log('✅ Found color in styleOverrideTable:', result.hex, '->', result.tailwindClass);
            break;
          }
        }
      }
      if (!textColor) {
        console.log('❌ No valid color in styleOverrideTable');
      }
    } else if (!textColor) {
      console.log('Method 3: No styleOverrideTable available');
    }
    
    // Apply the extracted color
    const classes = [];
    if (textColor && tailwindColorClass) {
      styles.push(`color: ${textColor} !important`);
      classes.push(tailwindColorClass);
      console.log(`🎨 Generated Tailwind class: ${tailwindColorClass}`);
      console.log(`🎨 Applied text color from ${colorSource}: ${textColor}`);
    } else {
      console.log('⚠️ CRITICAL: No text color found for text node!');
      console.log('This may cause text to appear black instead of the intended color.');
    }
    console.log('=== END COMPREHENSIVE TEXT COLOR EXTRACTION ===\n');
    
    return { styles: styles.join('; '), classes };
  }

  // Generate font stack with web-safe fallbacks
  generateFontStack(fontFamily, fontPostScriptName) {
    const webSafeFonts = {
      'Arial': 'Arial, sans-serif',
      'Helvetica': 'Helvetica, Arial, sans-serif',
      'Times': 'Times, "Times New Roman", serif',
      'Courier': 'Courier, "Courier New", monospace',
      'Verdana': 'Verdana, sans-serif',
      'Georgia': 'Georgia, serif',
      'Palatino': 'Palatino, serif',
      'Garamond': 'Garamond, serif',
      'Bookman': 'Bookman, serif',
      'Trebuchet MS': '"Trebuchet MS", sans-serif',
      'Arial Black': '"Arial Black", sans-serif',
      'Impact': 'Impact, sans-serif'
    };
    
    // Check if it's a web-safe font
    if (webSafeFonts[fontFamily]) {
      return webSafeFonts[fontFamily];
    }
    
    // For custom fonts, include Google Fonts import and fallback
    const fallback = fontFamily.includes('serif') ? 'serif' : 'sans-serif';
    return `"${fontFamily}", ${fallback}`;
  }

  // Enhanced gradient CSS
  generateGradientCSS(fill) {
    if (!fill.gradientStops) return '';
    
    const stops = fill.gradientStops.map(stop => {
      const { r, g, b, a } = stop.color;
      const position = Math.round(stop.position * 100);
      return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a !== undefined ? a : 1}) ${position}%`;
    }).join(', ');
    
    // Calculate gradient angle from transform
    let angle = 90; // default
    if (fill.gradientTransform) {
      // Extract angle from transform matrix
      const [[a, b], [c, d]] = fill.gradientTransform;
      angle = Math.round(Math.atan2(b, a) * (180 / Math.PI));
    }
    
    return `background: linear-gradient(${angle}deg, ${stops})`;
  }

  // NEW: Radial gradient CSS
  generateRadialGradientCSS(fill) {
    if (!fill.gradientStops) return '';
    
    const stops = fill.gradientStops.map(stop => {
      const { r, g, b, a } = stop.color;
      const position = Math.round(stop.position * 100);
      return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a !== undefined ? a : 1}) ${position}%`;
    }).join(', ');
    
    return `background: radial-gradient(circle, ${stops})`;
  }

  // Extract text content with formatting
  extractTextContent(node) {
    return node.characters || '';
  }

  // Enhanced text tag selection
  getTextTag(node) {
    if (!node.style || !node.style.fontSize) return 'span';
    
    const fontSize = node.style.fontSize;
    const fontWeight = node.style.fontWeight || 400;
    
    // More intelligent tag selection
    if (fontSize >= 32 && fontWeight >= 600) return 'h1';
    if (fontSize >= 24 && fontWeight >= 600) return 'h2';
    if (fontSize >= 20 && fontWeight >= 600) return 'h3';
    if (fontSize >= 18 && fontWeight >= 600) return 'h4';
    if (fontSize >= 16 && fontWeight >= 600) return 'h5';
    if (fontSize >= 14 && fontWeight >= 600) return 'h6';
    if (fontSize >= 16) return 'p';
    
    return 'span';
  }

  // Enhanced child rendering with proper context
  renderChildren(node, depth, parentBounds, images) {
    if (!node.children || node.children.length === 0) return '';
    
    return node.children
      .filter(child => child.visible !== false)
      .map(child => this.renderNode(child, depth, parentBounds, images))
      .join('\n');
  }

  // Generate complete HTML with enhanced styling
  generateCompleteHTML(nodes, fileName = 'Figma Design', images = {}) {
    const content = nodes
      .filter(node => node.visible !== false)
      .map(node => this.renderNode(node, 1, null, images))
      .join('\n');
    
    // Extract unique fonts for Google Fonts import
    const fonts = this.extractFonts(nodes);
    const fontImports = this.generateFontImports(fonts);
    
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${fileName}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  ${fontImports}
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      /* Remove color: inherit to allow text colors to work properly */
    }
    
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      /* Remove color: initial to allow Figma text colors to work */
    }
    
    .figma-container {
      position: relative;
      width: 100%;
      min-height: 100vh;
      overflow-x: auto;
      background: white;
    }
    
    .figma-frame, .figma-section {
      position: relative;
    }
    
    .figma-group {
      position: relative;
    }
    
    .figma-text {
      white-space: pre-wrap;
      word-wrap: break-word;
      /* Remove color: inherit to allow inline styles to work */
    }
    
    .figma-image {
      object-fit: cover;
    }
    
    .figma-ellipse {
      border-radius: 50%;
    }
    
    .figma-button {
      cursor: pointer !important;
      border: none !important;
      outline: none !important;
      background: none !important;
      font-family: inherit !important;
      font-size: inherit !important;
      line-height: inherit !important;
      text-align: inherit !important;
      text-decoration: none !important;
      display: inline-block !important;
      transition: opacity 0.2s ease !important;
      /* Ensure button text colors are preserved */
      color: inherit !important;
    }
    
    .figma-button:hover {
      opacity: 0.8 !important;
    }
    
    .figma-button * {
      pointer-events: none !important;
      /* Ensure child text elements inherit button colors */
      color: inherit !important;
    }
    
    /* Ensure button text specifically inherits colors properly */
    .figma-button .figma-text {
      color: inherit !important;
    }
    
    .figma-vector, .figma-polygon {
       background-size: contain;
       background-repeat: no-repeat;
       background-position: center;
     }
     
     .figma-line {
       background-color: currentColor;
     }
     
     .figma-boolean-operation,
     .figma-regular-polygon {
       background-size: contain;
       background-repeat: no-repeat;
       background-position: center;
     }
     
     /* Responsive adjustments */
    @media (max-width: 768px) {
      .figma-container {
        overflow-x: scroll;
      }
    }
    
    /* High-fidelity rendering improvements */
    .figma-rectangle,
    .figma-frame,
    .figma-section,
    .figma-ellipse,
    .figma-polygon,
    .figma-vector,
    .figma-image {
      image-rendering: -webkit-optimize-contrast;
      image-rendering: crisp-edges;
    }
  </style>
</head>
<body>
  <div class="figma-container">
${content}
  </div>
</body>
</html>`;
  }

  // Extract fonts from nodes recursively
  extractFonts(nodes) {
    const fonts = new Set();
    
    const traverse = (node) => {
      if (node.type === 'TEXT' && node.style && node.style.fontFamily) {
        fonts.add(node.style.fontFamily);
      }
      
      if (node.children) {
        node.children.forEach(traverse);
      }
    };
    
    nodes.forEach(traverse);
    return Array.from(fonts);
  }

  // Generate Google Fonts imports
  generateFontImports(fonts) {
    if (fonts.length === 0) return '';
    
    const googleFonts = fonts
      .filter(font => !['Arial', 'Helvetica', 'Times', 'Courier', 'Verdana', 'Georgia'].includes(font))
      .map(font => font.replace(/\s+/g, '+'))
      .join('|');
    
    if (googleFonts) {
      return `<link href="https://fonts.googleapis.com/css2?family=${googleFonts}:wght@100;200;300;400;500;600;700;800;900&display=swap" rel="stylesheet">`;
    }
    
    return '';
  }
}

module.exports = FigmaRenderer;