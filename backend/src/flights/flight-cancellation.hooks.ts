// Lets other modules react when an airline cancels a flight (FLT-06) without the flights
// module importing them, so there is no circular import. Added by Joumana Hozayen (review A3).
import { Injectable } from '@nestjs/common';

// Added by Mohamed Hesham: FLT-05 - new times, already in each airport's local time.
export interface FlightRescheduled {
  flightId: string;
  flightNumber: string;
  departureLocal: string;
  arrivalLocal: string;
  // Changed by Mohamed Hesham: FLT-05 - UTC instants for the times stored on bookings.
  departureAt: Date;
  arrivalAt: Date;
}

export interface FlightCancellationListener {
  onFlightCancelled(flightId: string): Promise<unknown>;
  // Added by Mohamed Hesham: FLT-05
  onFlightRescheduled?(change: FlightRescheduled): Promise<unknown>;
}

@Injectable()
export class FlightCancellationHooks {
  private readonly listeners: FlightCancellationListener[] = [];

  register(listener: FlightCancellationListener): void {
    this.listeners.push(listener);
  }

  /** Runs every listener in order; a failing listener stops the cancellation response with its error. */
  async notifyCancelled(flightId: string): Promise<void> {
    for (const listener of this.listeners)
      await listener.onFlightCancelled(flightId);
  }

  // Added by Mohamed Hesham: FLT-05
  async notifyRescheduled(change: FlightRescheduled): Promise<void> {
    for (const listener of this.listeners)
      await listener.onFlightRescheduled?.(change);
  }
}
