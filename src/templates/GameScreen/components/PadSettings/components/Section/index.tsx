import styled from 'styled-components';

/** The controller's buttons, under the pause's numbers. */
export const Section = styled.section`
  display: grid;
  justify-items: center;
  gap: ${({ theme }) => theme.spacing('s')};
  inline-size: min(100%, 26rem);
`;
