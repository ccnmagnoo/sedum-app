import { space } from '@sedum/shared/theme';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';
import { Button, Card, Screen, Text, TextField } from '@/components';
import { spaces as actions } from '@/services/actions';
import { useSnapshot } from '@/services/SnapshotProvider';

/** Spaces (REQ-PLANT-06): create, rename, order and remove. Removing only unassigns plants. */
export default function SpacesScreen() {
  const { t } = useTranslation(['settings', 'common', 'plants']);
  const s = useSnapshot();
  const [name, setName] = useState('');
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const ids = s.spaces.map((sp) => sp.id);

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
          {renaming?.id === sp.id ? (
            <>
              <TextField label={t('plants:add.spaceName')} value={renaming.name} onChangeText={(v) => setRenaming({ id: sp.id, name: v })} autoFocus />
              <Button
                label={t('common:actions.save')}
                disabled={!renaming.name.trim()}
                onPress={() => {
                  actions.rename(sp.id, renaming.name);
                  setRenaming(null);
                }}
              />
            </>
          ) : (
            <Text variant="headline">{sp.name}</Text>
          )}
          <View style={styles.row}>
            {i > 0 ? <Button kind="secondary" label={t('settings:spaces.moveUp')} onPress={() => move(i, -1)} /> : null}
            {i < s.spaces.length - 1 ? <Button kind="secondary" label={t('settings:spaces.moveDown')} onPress={() => move(i, 1)} /> : null}
            <Button kind="secondary" label={t('common:actions.rename')} onPress={() => setRenaming({ id: sp.id, name: sp.name })} />
            <Button kind="secondary" label={t('common:actions.delete')} onPress={() => remove(sp.id, sp.name)} />
          </View>
        </Card>
      ))}
      <TextField label={t('plants:add.newSpace')} placeholder={t('plants:add.spaceName')} value={name} onChangeText={setName} />
      <Button
        label={t('plants:add.newSpace')}
        disabled={!name.trim()}
        onPress={() => {
          actions.create(name);
          setName('');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs } });
