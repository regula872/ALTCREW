import React from 'react';
import { Ticket } from '../../types';
import { TicketPassStage } from './Screen51TicketPass';

export interface Screen54FlashAlbumOpenProps {
  ticket?: Ticket;
  onBack: () => void;
  onOpenFlashAlbum: () => void;
  onSeeMyTicket: () => void;
}

export const Screen54FlashAlbumOpen: React.FC<Screen54FlashAlbumOpenProps> = ({
  ticket,
  onBack,
  onOpenFlashAlbum,
  onSeeMyTicket,
}) => {
  return (
    <TicketPassStage
      mode="checked_in"
      ticket={ticket}
      onBack={onBack}
      onOptionsPress={onSeeMyTicket}
      onOpenFlashAlbum={onOpenFlashAlbum}
    />
  );
};
