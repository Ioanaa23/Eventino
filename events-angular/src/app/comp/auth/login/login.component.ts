import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {AuthService} from "../../../services/authservice";

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  userId: number = 0;
  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  submit() {
    if (this.form.invalid) return;

    const email = this.form.value.email ?? '';
    const password = this.form.value.password ?? '';

    this.auth.login({ email, password }).subscribe({
      next: (response) => {
        console.log('Login success:', response);
        if (response.success && response.data) {
          this.userId = response.data.user.id;
          localStorage.setItem('uid', String(this.userId));
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          if (returnUrl) {
            this.router.navigateByUrl(returnUrl);
            return;
          }

          if (this.auth.isAdmin()) {
            console.log("User is ADMIN - redirecting to admin panel");
            this.router.navigate(['/admin-panel']);
          } else {
            console.log("User is regular USER - redirecting to user dashboard");
            this.router.navigate(['/user-dashboard']);
          }
        }
      },
      error: err => {
        console.error('Login failed', err);
        const errorMessage = err.error?.message || err.message || 'Unknown error';
        alert('Login failed: ' + errorMessage);
      }
    });
  }
}
