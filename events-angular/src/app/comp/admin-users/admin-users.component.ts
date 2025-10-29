import { Component, OnInit } from '@angular/core';
import { AdminService, AdminUser } from '../../services/admin.service';
import { AuthService } from '../../services/authservice';
import { Router } from '@angular/router';

@Component({
  selector: 'app-admin-users',
  templateUrl: './admin-users.component.html',
  styleUrls: ['./admin-users.component.css']
})
export class AdminUsersComponent implements OnInit {
  users: AdminUser[] = [];
  loading = true;
  error: string | null = null;
  isAdmin = false;

  // Pagination
  currentPage = 1;
  pageSize = 20;
  totalPages = 0;
  totalCount = 0;

  // Edit role modal
  editingUser: AdminUser | null = null;
  selectedRoles: string[] = [];
  showRoleModal = false;

  // Delete confirmation
  deletingUser: AdminUser | null = null;
  showDeleteModal = false;

  // Create user modal
  showCreateModal = false;
  newUserEmail = '';
  newUserPassword = '';
  newUserRoles: string[] = ['USER'];

  constructor(
    private adminService: AdminService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Verifică dacă utilizatorul este admin
    this.isAdmin = this.authService.isAdmin();

    if (!this.isAdmin) {
      this.router.navigate(['/']);
      return;
    }

    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.error = null;

    this.adminService.getAllUsers(this.currentPage, this.pageSize).subscribe({
      next: (response) => {
        if (response.success) {
          this.users = response.data.users;
          this.currentPage = response.data.pagination.page;
          this.pageSize = response.data.pagination.limit;
          this.totalPages = response.data.pagination.totalPages;
          this.totalCount = response.data.pagination.totalCount;
        } else {
          this.error = response.message || 'Eroare la încărcarea utilizatorilor';
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Eroare la încărcarea utilizatorilor:', err);
        this.error = 'Nu s-au putut încărca utilizatorii. Vă rugăm să încercați din nou.';
        this.loading = false;
      }
    });
  }

  // Pagination methods
  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadUsers();
    }
  }

  nextPage(): void {
    this.goToPage(this.currentPage + 1);
  }

  previousPage(): void {
    this.goToPage(this.currentPage - 1);
  }

  // Role management
  openRoleModal(user: AdminUser): void {
    this.editingUser = user;
    this.selectedRoles = [...user.roles];
    this.showRoleModal = true;
  }

  closeRoleModal(): void {
    this.editingUser = null;
    this.selectedRoles = [];
    this.showRoleModal = false;
  }

  toggleRole(role: string): void {
    if (this.selectedRoles.includes(role)) {
      this.selectedRoles = this.selectedRoles.filter(r => r !== role);
    } else {
      this.selectedRoles.push(role);
    }
  }

  saveRoles(): void {
    if (!this.editingUser || this.selectedRoles.length === 0) {
      return;
    }

    this.adminService.updateUserRole(this.editingUser.id, this.selectedRoles).subscribe({
      next: (response) => {
        if (response.success) {
          // Update local data
          const userIndex = this.users.findIndex(u => u.id === this.editingUser!.id);
          if (userIndex !== -1) {
            this.users[userIndex].roles = this.selectedRoles;
          }
          this.closeRoleModal();
        } else {
          alert('Eroare: ' + (response.message || 'Nu s-a putut actualiza rolul'));
        }
      },
      error: (err) => {
        console.error('Eroare la actualizare rol:', err);
        alert('Nu s-a putut actualiza rolul utilizatorului');
      }
    });
  }

  // Delete user
  openDeleteModal(user: AdminUser): void {
    this.deletingUser = user;
    this.showDeleteModal = true;
  }

  closeDeleteModal(): void {
    this.deletingUser = null;
    this.showDeleteModal = false;
  }

  confirmDelete(): void {
    if (!this.deletingUser) {
      return;
    }

    this.adminService.deleteUser(this.deletingUser.id).subscribe({
      next: (response) => {
        if (response.success) {
          // Remove from local list
          this.users = this.users.filter(u => u.id !== this.deletingUser!.id);
          this.totalCount--;
          this.closeDeleteModal();

          // Reload if current page is empty and not the first page
          if (this.users.length === 0 && this.currentPage > 1) {
            this.currentPage--;
            this.loadUsers();
          }
        } else {
          alert('Eroare: ' + (response.message || 'Nu s-a putut șterge utilizatorul'));
        }
      },
      error: (err) => {
        console.error('Eroare la ștergere utilizator:', err);
        alert('Nu s-a putut șterge utilizatorul');
      }
    });
  }

  // Helper methods
  getRoleBadgeClass(role: string): string {
    return role === 'ADMIN' ? 'badge-admin' : 'badge-user';
  }

  getRolesDisplay(roles: string[]): string {
    return roles.join(', ');
  }

  // Create user methods
  openCreateModal(): void {
    this.newUserEmail = '';
    this.newUserPassword = '';
    this.newUserRoles = ['USER'];
    this.showCreateModal = true;
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
    this.newUserEmail = '';
    this.newUserPassword = '';
    this.newUserRoles = ['USER'];
  }

  toggleNewUserRole(role: string): void {
    if (this.newUserRoles.includes(role)) {
      this.newUserRoles = this.newUserRoles.filter(r => r !== role);
    } else {
      this.newUserRoles.push(role);
    }
  }

  createUser(): void {
    if (!this.newUserEmail || !this.newUserPassword || this.newUserRoles.length === 0) {
      alert('Te rog completează toate câmpurile!');
      return;
    }

    // Validare email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.newUserEmail)) {
      alert('Email invalid!');
      return;
    }

    // Validare password
    if (this.newUserPassword.length < 6) {
      alert('Parola trebuie să aibă minim 6 caractere!');
      return;
    }

    this.adminService.createUser(this.newUserEmail, this.newUserPassword, this.newUserRoles).subscribe({
      next: (response) => {
        if (response.success) {
          alert('Utilizator creat cu succes!');
          this.closeCreateModal();
          this.loadUsers(); // Reload the list
        } else {
          alert('Eroare: ' + (response.message || 'Nu s-a putut crea utilizatorul'));
        }
      },
      error: (err) => {
        console.error('Eroare la creare utilizator:', err);
        if (err.status === 409) {
          alert('Un utilizator cu acest email există deja!');
        } else {
          alert('Nu s-a putut crea utilizatorul');
        }
      }
    });
  }
}




