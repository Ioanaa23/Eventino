import { Component, HostBinding } from '@angular/core';
import { trigger, state, style, transition, animate } from '@angular/animations';
import {ModalPayload, ModalService} from "../../services/modalservice";

@Component({
  selector: 'app-modal',
  templateUrl: './modal.component.html',
  styleUrls: ['./modal.component.scss'],
  animations: [
    trigger('scaleIn', [
      transition(':enter', [
        style({ transform: 'scale(0.5)', opacity: 0 }),
        animate('200ms ease-out', style({ transform: 'scale(1)', opacity: 1 }))
      ]),
      transition(':leave', [
        animate('150ms ease-in', style({ transform: 'scale(0.5)', opacity: 0 }))
      ])
    ])
  ]
})
export class ModalComponent {
  payload: ModalPayload | null = null;

  @HostBinding('class.open') get isOpen() { return !!this.payload; }

  constructor(private modal: ModalService) {
    this.modal.state$.subscribe((p: any) => (this.payload = p));
  }

  close() { this.modal.close(); }
}
