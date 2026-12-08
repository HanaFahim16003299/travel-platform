'use clinet';

import { useEffect, useId, useRef , type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';

interface ModalProps {
    open: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
}
