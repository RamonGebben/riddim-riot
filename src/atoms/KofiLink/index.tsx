import styled from 'styled-components';

const KOFI_URL = 'https://ko-fi.com/T6T1M98RD';
const KOFI_BADGE = 'https://storage.ko-fi.com/cdn/kofi2.png?v=6';

const Anchor = styled.a`
  display: inline-flex;
  border-radius: ${({ theme }) => theme.borderRadius('s')};

  & img {
    display: block;
    height: 36px;
    border: 0;
  }

  &:focus-visible {
    outline: ${({ theme }) => theme.borderWidth('base')} solid
      ${({ theme }) => theme.color('focus')};
    outline-offset: ${({ theme }) => theme.borderWidth('base')};
  }
`;

/** Ko-fi's own badge: a tip for the game, in a new tab. */
export const KofiLink = () => (
  <Anchor href={KOFI_URL} target="_blank" rel="noopener noreferrer">
    <img src={KOFI_BADGE} height={36} alt="Buy Me a Coffee at ko-fi.com" />
  </Anchor>
);
