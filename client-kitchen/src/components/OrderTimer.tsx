import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  createdAt: string;
}

export default function OrderTimer({ createdAt }: Props) {
  const { t } = useTranslation();
  const [elapsed, setElapsed] = useState('');

  useEffect(() => {
    const update = () => {
      const diff = Date.now() - new Date(createdAt).getTime();
      const mins = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setElapsed(`${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [createdAt]);

  const isUrgent = useMemo(() => {
    const mins = Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000);
    return mins > 10;
  }, [elapsed, createdAt]);

  return (
    <div className={`text-xs mt-1 ${isUrgent ? 'text-[#FF4D4F] font-bold' : 'text-white/30'}`}>
      ⏱ {elapsed}
      {isUrgent && <span className="ml-1 animate-pulse">{t('kitchen.overtime')}</span>}
    </div>
  );
}
