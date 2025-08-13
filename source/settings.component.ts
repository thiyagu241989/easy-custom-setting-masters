import { CommonModule } from '@angular/common';
import { Component, LOCALE_ID } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { HttpService } from '../../../shared/services/http.service';
import { IDropdownList } from '../../../shared/interfaces/common.interface';
import { API_PATH } from '../../../shared/models/api.model';
import { Subscription } from 'rxjs';
import {
  CLICKED_ACTION_ITEM,
  DEFAULT_MESSAGE,
} from '../../../shared/contants/api';
import { AlertService } from '../../../shared/services/alert.service';
import { RouterOutlet } from '@angular/router';
import Swal from 'sweetalert2';
@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterOutlet, ReactiveFormsModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {
  masterGroupList: any[] = [];
  searchTerm: string = '';

  constructor(
    private httpService: HttpService,
    private alertService: AlertService,
    private fb: FormBuilder
  ) {
    this.getMasterList();
    this.initializeForm();
  }

  getMasterList() {
    this.httpService.get('/master/get-all').subscribe({
      next: (response: any) => {
        this.masterGroupList = response?.data.sort((a:any,b:any)=> a.display_label.localeCompare(b.display_label));
      },
      error: (error: any) => {
        console.log('error:', error);
      },
    });
  }

  filterList(): void {
    this.filterTypeTeamList = this.typeTeamList.filter((item) =>
      item.display_label.toLowerCase().includes(this.searchTerm.toLowerCase())
    );
  }

  selectedMasterItem: any = null;
  selectMasterItem(item: any) {
    console.log('>>>item', item);
    this.selectedMasterItem = item;
    this.getTypeMasterList(item.id);
  }

  typeTeamList: any[] = [];
  filterTypeTeamList: any[] = [];
  getTypeMasterList(typeId: number) {
    this.typeTeamList = [];
    this.filterTypeTeamList = [];
    this.httpService
      .get(API_PATH.GET_ALL_MASTER_BY_TYPE + `/${typeId}`)
      .subscribe({
        next: (response: any) => {
          this.typeTeamList =
            response?.data.length &&
            response?.data.map((elm: any) => ({
              ...elm,
              isSelected: elm.activeStatus,
            }));
          this.filterTypeTeamList = [...this.typeTeamList];
        },
        error: (error: any) => {
          console.log('error:', error);
        },
      });
  }

  selectedMasterChildItem: any = null;
  selectMasterChildItem(item: any, action: string) {
    console.log('>>>item', item, action);
    this.selectedMasterChildItem = item;
    this.formLoadRawValue();
    switch (action) {
      case 'edit':
        this.onEditForm();
        break;
      case 'remove':
        this.onDeleteChildItem();
        break;
      case 'status':
        this.toggleStatus();
        break;
      default:
        break;
    }
  }

  onEditForm() {
    this.clickedByUserAction = CLICKED_ACTION_ITEM.EDIT;
  }

  toggleStatus(): void {
    this.clickedByUserAction = CLICKED_ACTION_ITEM.STATUS;
    this.selectedMasterChildItem.isSelected =
      !this.selectedMasterChildItem.isSelected;
    let payload = this.getFormToPayload();
    payload = { ...payload, activeStatus: "0", status: "1" };
    this.formUpdate(payload); //Edit Form
  }

  onDeleteChildItem() {
    this.clickedByUserAction = CLICKED_ACTION_ITEM.REMOVE;
    let payload = this.getFormToPayload();
    Swal.fire({
        title: 'Are you sure?',
        text: 'Do you really want to delete this item?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Yes, delete it!',
      }).then((result) => {
        if (result.isConfirmed && this.selectedMasterChildItem?.id) {
            payload = { ...payload, activeStatus: "0", status: "0" };
            this.formUpdate(payload); //Edit Form
        }
      });
  }

  // type setting CRUD -------------------------------
  masterItemForm!: FormGroup;
  actionView = CLICKED_ACTION_ITEM.VIEW;
  actionEdit = CLICKED_ACTION_ITEM.EDIT;
  subscriptions: Subscription[] = [];

  clickedByUserAction = CLICKED_ACTION_ITEM.ADD; //Default

  initializeForm() {
    this.masterItemForm = this.fb.group({
      master_id: [null],
      record_id: [null],
      display_label: [null, [Validators.required]],
      description: [null, [Validators.required]],
    });
  }

  // marks all form controls in the given form group as touched.
  markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach((control) => {
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      } else {
        control.markAsTouched();
      }
    });
  }

  // resets the form to its initial state.
  resetForm() {
    this.masterItemForm.reset();
    this.clearFormErrors();
  }

  // clears validation errors for all form controls in the form group.
  clearFormErrors() {
    Object.keys(this.masterItemForm.controls).forEach((key) => {
      const control = this.masterItemForm.get(key);
      if (control) {
        control.clearValidators();
        control.updateValueAndValidity();
      }
    });
  }

  onSubmit(event: Event) {
    event.preventDefault();
    if (this.masterItemForm.invalid) {
      this.markFormGroupTouched(this.masterItemForm);
      return;
    }

    const payload = this.getFormToPayload();
    this.formUpdate(payload); //Edit Form
  }

  getFormToPayload() {
    return {
      ...this.masterItemForm?.value,
      master_id: this.selectedMasterItem?.['id'] || 0,
      record_id: this.selectedMasterChildItem?.['id'] || 0,
      activeStatus:
        String(this.selectedMasterChildItem?.['activeStatus'] || '1') ,
      status: String(this.selectedMasterChildItem?.['status'] || '1'),
    };
  }

  formCreation(payload: any) {
    console.log(payload);
    const customerSubscription$ = this.httpService
      .post(API_PATH.CREATE_NEW_MASTER, payload)
      .subscribe({
        next: (response) => {
          this.alertService.showSuccess({
            message:
              'Master' + ' ' + DEFAULT_MESSAGE.GENERIC_CREATE_SUCCESS_MESSAGE,
          });
          this.resetForm();
        },
        error: (error) => {
          this.alertService.showError({
            message: error?.error?.message || DEFAULT_MESSAGE.ERROR,
          });
        },
      });
    this.subscriptions.push(customerSubscription$);
  }

  formUpdate(payload: any) {
    const customerSubscription$ = this.httpService
      .post(API_PATH.CREATE_NEW_MASTER, payload)
      .subscribe({
        next: (response) => {
          this.alertService.showSuccess({
            message:
              'Master' + ' ' + DEFAULT_MESSAGE.GENERIC_UPDATE_SUCCESS_MESSAGE,
          });
          this.resetForm();
          this.getTypeMasterList(this.selectedMasterItem.id);
        },
        error: (error) => {
          this.alertService.showError({
            message: error?.error?.message || DEFAULT_MESSAGE.ERROR,
          });
        },
      });
    this.subscriptions.push(customerSubscription$);
  }

  isDisabled: boolean = false;
  formLoadRawValue() {
    if (this.clickedByUserAction === CLICKED_ACTION_ITEM.VIEW) {
      this.masterItemForm.disable();
      this.isDisabled = true;
    } else {
      this.masterItemForm.enable();
      this.isDisabled = false;
    }
    // Assign object values to form controls
    this.patchFormValues();
  }

  patchFormValues() {
    this.masterItemForm.patchValue(this.selectedMasterChildItem);
  }

  resetChildForm(){
    this.selectedMasterChildItem = null;
    this.clickedByUserAction = CLICKED_ACTION_ITEM.ADD;
    this.resetForm();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((sb) => sb.unsubscribe());
  }
}
