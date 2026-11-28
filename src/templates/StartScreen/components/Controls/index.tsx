import styled, { css } from 'styled-components';
import { TOUCH_SCREEN } from '~/utils/landscape';

/**
 * A list of controls, shown only for the pointer in hand - or a
 * controller's, which take over from both while one is connected.
 */
export const Controls = styled.dl<{
  $pointer: 'mouse' | 'touch' | 'pad';
  $hidden?: boolean;
}>`
  display: ${({ $pointer }) => ($pointer === 'touch' ? 'none' : 'grid')};
  grid-template-columns: auto 1fr;
  gap: ${({ theme }) => theme.spacing('xxs')}
    ${({ theme }) => theme.spacing('s')};
  margin: 0;
  font-size: ${({ theme }) => theme.fontSize('s')};

  & dd {
    margin: 0;
  }

  @media ${TOUCH_SCREEN} {
    display: ${({ $pointer }) => ($pointer === 'mouse' ? 'none' : 'grid')};
  }

  ${({ $hidden }) =>
    $hidden &&
    css`
      && {
        display: none;
      }
    `}
`;
