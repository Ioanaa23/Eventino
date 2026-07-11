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
  eventSearchTerm = '';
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
      artist: ['', Validators.required],
      category: ['', Validators.required],
      location: ['', Validators.required],
      date: ['', Validators.required],
      startTime: ['', Validators.required],
      organizer: [''],
      guests: [''],
      description: ['', Validators.required],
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

  get filteredEvents(): Event[] {
    const searchTerm = this.eventSearchTerm.trim().toLowerCase();

    if (!searchTerm) {
      return this.events;
    }

    return this.events.filter(event =>
      event.title.toLowerCase().includes(searchTerm)
    );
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
      hasSeatMap: !!this.eventForm.value.hasSeatMap,
      ticketTypes: [],
      seats: []
    };

    this.eventService.addEvent(newEvent).subscribe({
      next: (res) => {
        const successMessage = newEvent.hasSeatMap
          ? `Evenimentul "${res.title}" a fost creat cu succes.`
          : `Evenimentul "${res.title}" a fost creat cu succes. Pentru a adăuga tipurile de bilet, intră în secțiunea Editează a evenimentului.`;

        this.modal.show({
          title: 'Eveniment adăugat!',
          message: successMessage,
          type: 'success'
        });

        this.eventForm.reset({
          title: '',
          artist: '',
          category: '',
          location: '',
          date: '',
          startTime: '',
          organizer: '',
          guests: '',
          description: '',
          imageUrl: '',
          loyaltyPoints: 0,
          hasSeatMap: false
        });
        this.loadEvents();
      },
      error: err => {
        const validationErrors = err.error?.errors
          ?.map((error: any) => error.message)
          .join('\n');
        const errorMessage = validationErrors || err.error?.message || 'Nu s-a putut adăuga evenimentul.';

        this.modal.show({
          title: 'Eroare!',
          message: errorMessage,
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
