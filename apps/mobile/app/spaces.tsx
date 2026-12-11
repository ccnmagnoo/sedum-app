import { space } from '@sedum/shared/theme';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';
import { Button, Card, ChoiceChips, Glyph, Screen, Text, TextField } from '@/components';
import { spaceIconOf, suggestSpaceIcon } from '@/features/spaces/domain/spaceIcon';
import { spaces as actions } from '@/services/actions';
import { useSnapshot } from '@/services/SnapshotProvider';
import { SPACE_GLYPH_KEYS, type SpaceGlyph } from '@/theme/glyphs';

/** Spaces (REQ-PLANT-06): create, rename, choose an icon, order and remove. Removing only unassigns plants. */
export default function SpacesScreen() {
  const { t } = useTranslation(['settings', 'common', 'plants']);
  const s = useSnapshot();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<SpaceGlyph | null>(null);
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const ids = s.spaces.map((sp) => sp.id);
  const iconChoices = SPACE_GLYPH_KEYS.map((k) => ({ value: k, label: t(`settings:spaces.icons.${k}`), glyph: k }));
  const newIcon = icon ?? suggestSpaceIcon(name);

  const move = (index: number, delta: number) => {
    const next = [...ids];
    const [item] = next.splice(index, 1);
    if (item === undefined) return;
    next.splice(index + delta, 0, item);
    actions.reorder(next);
  };

  const remove = (id: string, label: string) =>
    Alert.alert(label, t('settings:spaces.deleteBody'), [
      { text: t('common:actions.cancel'), style: 'cancel' },
      { text: t('common:actions.delete'), style: 'destructive', onPress: () => actions.remove(id) },
    ]);

  return (
    <Screen>
      {s.spaces.length === 0 ? <Text color="inkMuted">{t('settings:spaces.empty')}</Text> : null}
      {s.spaces.map((sp, i) => (
        <Card key={sp.id}>
          {editing?.id === sp.id ? (
            <>
              <TextField label={t('plants:add.spaceName')} value={editing.name} onChangeText={(v) => setEditing({ id: sp.id, name: v })} />
              <Text variant="headline">{t('settings:spaces.iconTitle')}</Text>
              <ChoiceChips<SpaceGlyph> label={t('settings:spaces.iconTitle')} selected={spaceIconOf(sp)} onSelect={(k) => actions.setIcon(sp.id, k)} choices={iconChoices} />
              <Button
                label={t('common:actions.save')}
                disabled={!editing.name.trim()}
                onPress={() => {
                  if (editing.name.trim() !== sp.name) actions.rename(sp.id, editing.name);
                  setEditing(null);
                }}
              />
            </>
          ) : (
            <View style={styles.title}>
              <Glyph name={spaceIconOf(sp)} scale={1.2} />
              <Text variant="headline">{sp.name}</Text>
            </View>
          )}
          <View style={styles.row}>
            {i > 0 ? <Button kind="secondary" label={t('settings:spaces.moveUp')} onPress={() => move(i, -1)} /> : null}
            {i < s.spaces.length - 1 ? <Button kind="secondary" label={t('settings:spaces.moveDown')} onPress={() => move(i, 1)} /> : null}
            {editing?.id !== sp.id ? <Button kind="secondary" label={t('common:actions.edit')} onPress={() => setEditing({ id: sp.id, name: sp.name })} /> : null}
            <Button kind="secondary" label={t('common:actions.delete')} onPress={() => remove(sp.id, sp.name)} />
          </View>
        </Card>
      ))}

      <Card>
        <Text variant="headline">{t('plants:add.newSpace')}</Text>
        <TextField label={t('plants:add.spaceName')} value={name} onChangeText={setName} />
        <Text variant="callout" color="inkMuted">
          {t('settings:spaces.iconTitle')}
        </Text>
        <ChoiceChips<SpaceGlyph> label={t('settings:spaces.iconTitle')} selected={newIcon} onSelect={setIcon} choices={iconChoices} />
        <Button
          label={t('plants:add.newSpace')}
          disabled={!name.trim()}
          onPress={() => {
            actions.create(name, newIcon);
            setName('');
            setIcon(null);
          }}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  title: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
