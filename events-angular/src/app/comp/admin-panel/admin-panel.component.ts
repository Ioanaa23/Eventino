import { Component, OnInit } from '@angular/core';
import { Event, EventService } from '../../services/eventservice';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../services/authservice';
import { ModalService } from '../../services/modalservice';

@Component({
  selector: 'app-admin-panel',
  templateUrl: './admin-panel.component.html',
  styleUrls: ['./admin-panel.component.css']
})
export class AdminPanelComponent implements OnInit {
  events: Event[] = [];
  eventForm: FormGroup;

  constructor(
    private eventService: EventService,
    private fb: FormBuilder,
    private router: Router,
    private auth: AuthService,
    private modal: ModalService
  ) {
    this.eventForm = this.fb.group({
      title: ['', Validators.required],
      artist: [''],
      category: [''],
      location: [''],
      date: ['', Validators.required],
      startTime: ['', Validators.required],
      organizer: [''],
      guests: [''],
      description: [''],
      imageUrl: [''],
      loyaltyPoints: [0],
      hasSeatMap: [false]
    });
  }

  ngOnInit(): void {
    this.loadEvents();
  }

  loadEvents(): void {
    this.eventService.getAllEvents().subscribe({
      next: (res) => this.events = res,
      error: (err) => console.error('Eroare la încărcare evenimente:', err)
    });
  }

  deleteEvent(id: number): void {
      this.eventService.deleteEvent(id).subscribe({
        next: () => {
          this.modal.show({
            title: 'Șters cu succes!',
            message: 'Evenimentul a fost eliminat.',
            type: 'success'
          });
          this.loadEvents();
        },
        error: err => {
          this.modal.show({
            title: 'Eroare!',
            message: 'Evenimentul nu a putut fi șters.',
            type: 'error'
          });
          console.error('Eroare la ștergere:', err);
        }
      });

  }

  addEvent(): void {
    if (this.eventForm.invalid) return;

    const newEvent: Event = {
      ...this.eventForm.value,
      ticketTypes: [],
      seats: []
    };

    this.eventService.addEvent(newEvent).subscribe({
      next: (res) => {
        this.modal.show({
          title: 'Eveniment adăugat!',
          message: `Evenimentul "${res.title}" a fost creat cu succes.`,
          type: 'success'
        });

        this.eventForm.reset();
        this.loadEvents();
        this.router.navigate(['/edit-event', res.id]);
      },
      error: err => {
        this.modal.show({
          title: 'Eroare!',
          message: 'Nu s-a putut adăuga evenimentul.',
          type: 'error'
        });
        console.error('Eroare la adăugare eveniment:', err);
      }
    });
  }


  goToEdit(id: number): void {
    this.router.navigate(['/edit-event', id]);
  }
}
