import { useState } from 'react';
import { JoinBanner } from '../../components/JoinBanner';
import { PillScroller } from '../../components/PillScroller';
import { Screen } from '../../components/Screen';
import { SegmentedControl } from '../../components/SegmentedControl';
import { ThumbnailSkeletonGrid } from '../../components/ThumbnailSkeletonGrid';

const KINDS = [
  { value: 'image', label: 'Image' },
  { value: 'video', label: 'Video' },
] as const;

const CATEGORIES = [
  'Abstract',
  'Sports',
  'Solid',
  'Nature',
  'Design',
  'Tech',
  'Office',
  'Home',
  'Fun',
  'Holiday',
] as const;

type Kind = (typeof KINDS)[number]['value'];
type Category = (typeof CATEGORIES)[number];

export function Backgrounds() {
  const [kind, setKind] = useState<Kind>('image');
  const [category, setCategory] = useState<Category>('Abstract');

  return (
    <Screen>
      <SegmentedControl
        aria-label="Background type"
        options={KINDS}
        value={kind}
        onChange={setKind}
      />
      <JoinBanner />
      <PillScroller
        aria-label="Categories"
        items={CATEGORIES}
        value={category}
        onChange={setCategory}
      />
      <ThumbnailSkeletonGrid />
    </Screen>
  );
}
