import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EventService, Event } from '../../services/eventservice';
import { SeatService } from '../../services/seatservice';
import { FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { ModalService } from '../../services/modalservice';

@Component({
  selector: 'app-edit-event',
  templateUrl: './edit-event.component.html',
  styleUrls: ['./edit-event.component.css']
})
export class EditEventComponent implements OnInit {
  eventId!: number;
  eventForm!: FormGroup;
  showSeatMap = false;
  newSeats: any[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private eventService: EventService,
    private seatService: SeatService,
    private fb: FormBuilder,
    private modal: ModalService
  ) {}

  ngOnInit(): void {
    this.eventId = Number(this.route.snapshot.paramMap.get('id'));

    this.eventForm = this.fb.group({
      title: ['', Validators.required],
      artist: [''],
      category: [''],
      location: [''],
      date: [''],
      startTime: [''],
      organizer: [''],
      guests: [''],
      description: [''],
      imageUrl: [''],
      loyaltyPoints: [0],
      hasSeatMap: [false],
      ticketTypes: this.fb.array([])
    });

    this.eventService.getEventById(this.eventId).subscribe(event => {
      this.eventForm.patchValue(event);
      this.showSeatMap = event.hasSeatMap;

      event.ticketTypes.forEach(t => {
        this.ticketTypes.push(this.fb.group({
          id: [t.id],
          name: [t.name, Validators.required],
          price: [t.price, Validators.required],
          quantity: [t.quantity, Validators.required]
        }));
      });
    });

    this.eventForm.get('hasSeatMap')?.valueChanges.subscribe(val => {
      this.showSeatMap = val;
    });
  }

  get ticketTypes(): FormArray {
    return this.eventForm.get('ticketTypes') as FormArray;
  }

  addTicketType(): void {
    this.ticketTypes.push(this.fb.group({
      name: ['', Validators.required],
      price: [0, Validators.required],
      quantity: [0, Validators.required]
    }));
  }

  removeTicketType(index: number): void {
    this.ticketTypes.removeAt(index);
  }

  addSeat(): void {
    const label = prompt('Etichetă loc (ex. A1)');
    const x = Number(prompt('Coordonată X'));
    const y = Number(prompt('Coordonată Y'));
    if (!label || isNaN(x) || isNaN(y)) return;
    this.newSeats.push({ label, x, y, reserved: false });
  }

  save(): void {
    const updated = this.eventForm.value as Event;

    this.eventService.updateEvent(this.eventId, updated).subscribe(() => {
      if (this.showSeatMap && this.newSeats.length > 0) {
        this.seatService.addSeatsToEvent(this.eventId, this.newSeats).subscribe(() => {
          this.modal.show({
            title: 'Actualizat!',
            message: 'Evenimentul a fost salvat cu locuri noi.',
            type: 'success'
          });
          this.router.navigate(['/admin-panel']);
        });
      } else {
        this.modal.show({
          title: 'Salvat',
          message: 'Evenimentul a fost salvat fără locuri noi.',
          type: 'success'
        });
        this.router.navigate(['/admin-panel']);
      }
    }, err => {
      this.modal.show({
        title: 'Eroare',
        message: 'Eroare la salvare: ' + (err.error?.message || 'server error'),
        type: 'error'
      });
    });
  }
}
