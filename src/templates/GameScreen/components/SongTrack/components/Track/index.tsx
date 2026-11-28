import styled from 'styled-components';

export const Track = styled.div`
  display: grid;
  justify-items: center;
  gap: ${({ theme }) => theme.spacing('xxs')};
  inline-size: min(36vw, 26rem);
  /* Narrower when the HUD's sides need the room (see Hud). */
  max-inline-size: 100%;
`;
