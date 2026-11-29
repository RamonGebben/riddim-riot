import styled from 'styled-components';

export const Heading = styled.h3`
  margin: 0;
  color: ${({ theme }) => theme.color('secondary')};
  font-family: ${({ theme }) => theme.fontFamily('mono')};
  font-size: ${({ theme }) => theme.fontSize('s')};
  letter-spacing: 0.08em;
  text-transform: uppercase;
`;
