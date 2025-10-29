import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PaidreservationsComponent } from './paid-reservations.component';

describe('PaidreservationsComponent', () => {
  let component: PaidreservationsComponent;
  let fixture: ComponentFixture<PaidreservationsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaidreservationsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PaidreservationsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
