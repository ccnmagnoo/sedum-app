import { fireEvent, render, screen } from '@testing-library/react-native';
import i18n from '@/i18n';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { Button } from './Button';
import { ReminderBadge } from './ReminderBadge';

describe('components', () => {
  it('Button is an accessible button and fires onPress', async () => {
    const onPress = jest.fn();
    await render(
      <ThemeProvider scheme="light">
        <Button label="Regar todas" onPress={onPress} />
      </ThemeProvider>,
    );
    const button = screen.getByRole('button', { name: 'Regar todas' });
    fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('ReminderBadge always shows a text label, not only color', async () => {
    await i18n.changeLanguage('es');
    await render(
      <ThemeProvider scheme="dark">
        <ReminderBadge reminder="CHECK" />
      </ThemeProvider>,
    );
    expect(screen.getByText('Revisa el suelo')).toBeTruthy();
  });
});
