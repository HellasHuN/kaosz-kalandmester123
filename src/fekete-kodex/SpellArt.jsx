import React from 'react';
import { groups, slug } from './catalog.js';

const art = import.meta.glob('./art/*.webp', { eager: true, query: '?url', import: 'default' });

export function SpellArt({ spell }) {
  const hash = Array.from(slug(spell)).reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 19);
  const picture = art[`./art/${slug(spell)}.webp`];
  return <span className="spell-art" aria-hidden="true" style={{
    '--school': groups[spell.group].color,
    '--art': picture ? `url("${picture}")` : undefined,
    '--phase': `${hash % 360}deg`,
    '--variant': `${hash % 23 - 11}deg`,
  }}><span>{groups[spell.group].emblem}</span></span>;
}
