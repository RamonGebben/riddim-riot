import styled from 'styled-components';

export const Hearts = styled.span`
  display: inline-flex;
  gap: ${({ theme }) => theme.spacing('xxs')};
  font-size: ${({ theme }) => theme.fontSize('l')};

  /* A phone held sideways: eight hearts mustn't crowd out the song. */
  @media (max-width: 900px) {
    font-size: ${({ theme }) => theme.fontSize('m')};
  }
`;
