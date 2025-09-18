import React from 'react';
import { Text, TextProps } from '@react-pdf/renderer';

/**
 * Safely renders text content for PDF, ensuring it's a string
 * @param content - Content to render
 * @returns Safe text content that can be rendered in PDFs
 */
export const renderSafeText = (content: any): string => {
  if (content === null || content === undefined) {
    return '';
  }
  
  if (typeof content === 'string') {
    return content;
  }
  
  if (typeof content === 'number' || typeof content === 'boolean') {
    return content.toString();
  }
  
  if (Array.isArray(content)) {
    return content.map(item => renderSafeText(item)).join(', ');
  }
  
  if (typeof content === 'object') {
    try {
      return JSON.stringify(content);
    } catch (error) {
      return '[Object]';
    }
  }
  
  return String(content);
};

/**
 * Props for SafeText component
 */
export interface SafeTextProps extends Omit<TextProps, 'children'> {
  children: any;
}

/**
 * Creates a Text component with safely rendered content
 * @param props - Component props including children of any type
 * @returns Text component with safely rendered content
 */
export const SafeText = ({ children, ...textProps }: SafeTextProps): JSX.Element => {
  const safeContent = renderSafeText(children);
  return React.createElement(Text, textProps, safeContent);
};

export default SafeText;