import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LoyalityPointsComponent } from './loyalty-points.component';

describe('LoyalityPointsComponent', () => {
  let component: LoyalityPointsComponent;
  let fixture: ComponentFixture<LoyalityPointsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoyalityPointsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LoyalityPointsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
