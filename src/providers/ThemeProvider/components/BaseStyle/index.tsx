import { createGlobalStyle } from 'styled-components';

export const BaseStyle = createGlobalStyle`
  body {
    margin: 0;
    background: ${({ theme }) => theme.color('background')};
    color: ${({ theme }) => theme.color('background', 'text')};
    font-family: ${({ theme }) => theme.fontFamily('base')};
    line-height: ${({ theme }) => theme.lineHeight('base')};
  }

  /*
    A controller moves focus from script, which browsers don't always mark
    as :focus-visible; while the pad is driving, focus always shows.
  */
  :root[data-input='pad'] :focus {
    outline: ${({ theme }) => theme.borderWidth('base')} solid
      ${({ theme }) => theme.color('focus')};
    outline-offset: ${({ theme }) => theme.borderWidth('base')};
  }
`;
