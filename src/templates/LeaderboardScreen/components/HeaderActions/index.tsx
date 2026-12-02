import styled from 'styled-components';

/** The tip jar beside the way back into a run. */
export const HeaderActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.spacing('s')};

  /* The call to action is a link here: centre it like the button. */
  & > a {
    display: inline-flex;
    align-items: center;
    text-decoration: none;
  }
`;
