import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {AuthService} from "../../../services/authservice";

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent {
  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    confirm: ['', Validators.required]
  });

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router
  ) {}

  submit() {
    if (this.form.invalid) return;


    const email = this.form.value.email ?? '';
    const password = this.form.value.password ?? ''
    const confirm = this.form.value.confirm ?? '';

    if (password !== confirm) {
      alert('Passwords do not match');
      return;
    }

    this.auth.register({ email, password, confirmPassword: confirm }).subscribe({
      next: (response) => {
        console.log('Registration successful:', response);
        alert('Account created successfully! You are now logged in.');
        // User is automatically logged in after registration
        this.router.navigate(['/dashboard']);
      },
      error: err => {
        console.error('Registration failed', err);
        const errorMessage = err.error?.message || err.message || 'Unknown error';
        alert('Registration failed: ' + errorMessage);
      }
    });

  }
}
