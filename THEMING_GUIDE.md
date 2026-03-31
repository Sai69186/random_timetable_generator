# Theming Guide

This project is set up for easy theming. You can customize the look and feel in multiple ways:

## Option 1: CSS Variables (Recommended)
Edit `frontend/src/styles/variables.css` to change colors, spacing, fonts, etc.

```css
:root {
  --color-primary: #667eea;  /* Change this to your brand color */
  --color-secondary: #764ba2;
  /* ... more variables */
}
```

## Option 2: JavaScript Theme Object
Edit `frontend/src/theme.js` for programmatic theme control.

```javascript
export const theme = {
  colors: {
    primary: '#667eea',  // Your brand color
    secondary: '#764ba2',
    // ... more colors
  }
};
```

## Option 3: Direct CSS
Edit `frontend/src/App.css` for complete control over styles.

## Quick Theme Changes

### Change Primary Color
In `variables.css`:
```css
--color-primary: #your-color;
--color-primary-hover: #your-darker-color;
```

### Change Background Gradient
```css
--bg-gradient: linear-gradient(135deg, #color1 0%, #color2 100%);
```

### Change Font
In `App.css`:
```css
body {
  font-family: 'Your Font', sans-serif;
}
```

## Popular Theme Examples

### Dark Theme
```css
--color-primary: #bb86fc;
--color-secondary: #03dac6;
--bg-gradient: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
--color-white: #121212;
--color-text: #ffffff;
```

### Professional Blue
```css
--color-primary: #0066cc;
--color-secondary: #004499;
--bg-gradient: linear-gradient(135deg, #0066cc 0%, #004499 100%);
```

### Modern Green
```css
--color-primary: #10b981;
--color-secondary: #059669;
--bg-gradient: linear-gradient(135deg, #10b981 0%, #059669 100%);
```

## Next Steps
1. Choose your theme colors
2. Update the CSS variables
3. Refresh the browser to see changes
4. Fine-tune as needed
