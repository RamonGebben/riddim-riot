import styled from 'styled-components';

/** Action, button, change: one line each, the columns lined up. */
export const Rows = styled.ul`
  display: grid;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  gap: ${({ theme }) => theme.spacing('xxs')}
    ${({ theme }) => theme.spacing('s')};
  inline-size: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
  text-align: start;
`;
