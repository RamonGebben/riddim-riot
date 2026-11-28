import { Button } from '~/atoms/Button';
import { Heading } from './components/Heading';
import { Key } from './components/Key';
import { Row } from './components/Row';
import { Rows } from './components/Rows';
import { Section } from './components/Section';

export interface PadBindingView {
  action: string;
  /** What it does, e.g. "Fire". */
  label: string;
  /** The button it's on, e.g. "R2". */
  button: string;
}

export interface PadSettingsProps {
  bindings: Array<PadBindingView>;
  /** The action waiting for its new button; null when none is. */
  listening: string | null;
  /** Wait for the next press on the pad, and put `action` on it. */
  onRebind: (action: string) => void;
  onCancel: () => void;
  onReset: () => void;
}

/**
 * The connected controller's buttons, each changeable: press Change, then
 * the button it should be on. The sticks are fixed: left moves, right aims.
 */
export const PadSettings = ({
  bindings,
  listening,
  onRebind,
  onCancel,
  onReset,
}: PadSettingsProps) => (
  <Section aria-labelledby="pad-settings-heading">
    <Heading id="pad-settings-heading">Controller</Heading>
    <Rows>
      {bindings.map(({ action, label, button }) => {
        const waiting = listening === action;
        return (
          <Row key={action}>
            <span>{label}</span>
            <Key $waiting={waiting} aria-live={waiting ? 'polite' : undefined}>
              {waiting ? 'Press a button…' : button}
            </Key>
            <Button
              $variant="quiet"
              aria-label={
                waiting ? `Cancel changing ${label}` : `Change ${label}`
              }
              onClick={() => (waiting ? onCancel() : onRebind(action))}
            >
              {waiting ? 'Cancel' : 'Change'}
            </Button>
          </Row>
        );
      })}
    </Rows>
    <Button $variant="quiet" onClick={onReset}>
      Reset controller buttons
    </Button>
  </Section>
);
