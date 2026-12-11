import { fireEvent, render, screen } from '@testing-library/react-native';
import i18n from '@/i18n';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { Button } from './Button';
import { ChoiceChips } from './ChoiceChips';
import { Logo } from './Logo';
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

  it('Logo is one image with the name and the localized tagline', async () => {
    await i18n.changeLanguage('pt-BR');
    await render(
      <ThemeProvider scheme="light">
        <Logo withName />
      </ThemeProvider>,
    );
    expect(screen.getByRole('image', { name: 'Sedum, Sua rotina verde' })).toBeTruthy();
  });

  it('chips with a glyph keep their text label for screen readers', async () => {
    const onSelect = jest.fn();
    await render(
      <ThemeProvider scheme="dark">
        <ChoiceChips label="Ícono" selected="bathroom" onSelect={onSelect} choices={[{ value: 'bathroom', label: 'Baño', glyph: 'bathroom' }, { value: 'garden', label: 'Jardín', glyph: 'garden' }]} />
      </ThemeProvider>,
    );
    fireEvent.press(screen.getByRole('radio', { name: 'Jardín' }));
    expect(onSelect).toHaveBeenCalledWith('garden');
    expect(screen.getByRole('radio', { name: 'Baño' }).props.accessibilityState).toMatchObject({ selected: true });
  });
});
