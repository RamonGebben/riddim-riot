import styled, { css } from 'styled-components';

/** The button an action is on, like a keycap; pulsing while it waits. */
export const Key = styled.kbd<{ $waiting: boolean }>`
  justify-self: end;
  padding: 0 ${({ theme }) => theme.spacing('xs')};
  border: ${({ theme }) => theme.borderWidth('s')} solid
    ${({ theme }) => theme.color('formBackground', 'emphasis')};
  border-radius: ${({ theme }) => theme.borderRadius('base')};
  font-family: ${({ theme }) => theme.fontFamily('mono')};
  font-size: ${({ theme }) => theme.fontSize('s')};
  white-space: nowrap;

  ${({ $waiting, theme }) =>
    $waiting &&
    css`
      border-color: ${theme.color('focus')};
      color: ${theme.color('quaternary')};
    `}
`;
