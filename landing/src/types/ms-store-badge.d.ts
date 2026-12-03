import 'react';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'ms-store-badge': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        productid?: string;
        productname?: string;
        cid?: string;
        'window-mode'?: 'direct' | 'full';
        theme?: 'dark' | 'light' | 'auto';
        size?: 'large' | 'small';
        language?: string;
        animation?: 'on' | 'off';
      };
    }
  }
}
