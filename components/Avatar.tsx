'use client';

import React, { useState } from 'react';
import Image, { type StaticImageData } from 'next/image';
import mayaAvatarImg from '@/src/assets/images/avatar_maya_lin_1797246021329.jpg';
import alexAvatarImg from '@/src/assets/images/avatar_alex_rivera_1797246021115.jpg';
import samiraAvatarImg from '@/src/assets/images/avatar_samira_okafor_1797246021757.jpg';
import { TEAM_MEMBERS } from '@/lib/seed-data';

const LOCAL_AVATARS: Record<string, StaticImageData> = {
  maya: mayaAvatarImg,
  alex: alexAvatarImg,
  samira: samiraAvatarImg,
};

interface AvatarProps {
  memberId: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  ring?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'w-5 h-5 text-[10px]',
  sm: 'w-6 h-6 text-[10px]',
  md: 'w-7 h-7 text-[11px]',
  lg: 'w-8 h-8 text-[12px]',
};

const SIZE_PX: Record<NonNullable<AvatarProps['size']>, number> = {
  xs: 20,
  sm: 24,
  md: 28,
  lg: 32,
};

export function Avatar({ memberId, size = 'md', ring = false, className = '' }: AvatarProps) {
  const [imgError, setImgError] = useState(false);
  const member = TEAM_MEMBERS[memberId] || TEAM_MEMBERS.maya;
  const sizeClass = SIZE_CLASSES[size];
  const sizePx = SIZE_PX[size];
  const ringClass = ring ? 'ring-2 ring-light-surface dark:ring-dark-surface' : 'border border-light-border dark:border-dark-border';
  const avatarSrc = LOCAL_AVATARS[member.id] || member.avatarUrl;

  if (imgError || !avatarSrc) {
    return (
      <span
        title={member.name}
        className={`${sizeClass} ${ringClass} ${member.colorClass} rounded-full inline-flex items-center justify-center font-label font-semibold shrink-0 ${className}`}
      >
        {member.initials}
      </span>
    );
  }

  return (
    <Image
      src={avatarSrc}
      alt={member.name}
      width={sizePx}
      height={sizePx}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`${sizeClass} ${ringClass} rounded-full object-cover shrink-0 ${className}`}
    />
  );
}
