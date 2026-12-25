'use client';
import { useState } from 'react';
import { FAVORITES, isFavorite, toggleFavorite, type Ref } from '@/lib/mine/schemas';
import { save, useCollection } from '@/lib/mine/use';
import { failure } from './common';
import { IconHeart } from './icons';

/** saves a reference to what it sits beside: a chapter, a dhikr or a hadith */
export default function FavButton({ target, label, text }: { target: Ref; label: string; text?: string }) {
  const favorites = useCollection(FAVORITES);
  const [error, setError] = useState('');
  const on = favorites ? isFavorite(favorites, target) : false;
  return (
    <span className="my-fav-wrap">
      <button
        type="button"
        className={`my-fav${text ? ' has-text' : ''}`}
        aria-pressed={on}
        aria-label={`${label} في المفضلة`}
        onClick={() => setError(failure(save(FAVORITES, (f) => toggleFavorite(f, target, Date.now()))))}
      >
        <IconHeart filled={on} />
        {text ? <span>{on ? 'في المفضلة' : text}</span> : null}
      </button>
      {error ? <span role="alert" className="my-fav-error">{error}</span> : null}
    </span>
  );
}
