'use client';
import { ADHKAR } from '@/lib/mine/schemas';
import { save, useCollection } from '@/lib/mine/use';
import BackupPanel, { BackupReminder } from './Backup';
import { MyScreen } from './common';
import OwnList from './OwnList';

const WORDS = { one: 'الذكر', add: 'ضيف ذكر', field: 'الذكر بكلامك', empty: 'اكتب أذكارك هنا، ورتّبها وعدّها زي ما تحب.' };

function Body() {
  const mine = useCollection(ADHKAR);
  return (
    <>
      <BackupReminder />
      <p className="set-card my-glass my-note">اللي هنا كلامك إنت، مش من نصوص التطبيق ومش متراجع.</p>
      {mine ? (
        <OwnList
          items={mine.items}
          listKey="mine"
          name="أذكاري"
          words={WORDS}
          change={(fn) => save(ADHKAR, (a) => ({ items: fn(a.items) }))}
        />
      ) : <p className="set-card my-glass my-empty">{WORDS.empty}</p>}
      <BackupPanel />
    </>
  );
}

export default function MyAdhkarClient() {
  return (
    <MyScreen title="أذكاري" sub="بكلامك إنت · على جهازك">
      <Body />
    </MyScreen>
  );
}
