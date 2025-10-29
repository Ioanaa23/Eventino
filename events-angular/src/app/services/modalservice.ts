import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface ModalPayload {
  title: string;
  message: string;
  type?: 'success' | 'error' | 'info';
}

@Injectable({ providedIn: 'root' })
export class ModalService {
  private _state$ = new BehaviorSubject<ModalPayload | null>(null);
  state$ = this._state$.asObservable();

  show(payload: ModalPayload) { this._state$.next(payload); }
  close()                     { this._state$.next(null);   }
}
