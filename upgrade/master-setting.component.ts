import { Component, OnInit } from "@angular/core";
import { FormBuilder, FormGroup, Validators } from "@angular/forms";

interface MasterGroup {
  id: number;
  display_label: string;
  description?: string;
}

interface MasterItem {
  id: number;
  display_label: string;
  description?: string;
  isSelected?: boolean;
}

@Component({
  selector: "app-master-setting",
  templateUrl: "./master-setting.component.html",
  styleUrls: ["./master-setting.component.scss"],
})
export class MasterSettingComponent implements OnInit {
  // Master groups
  masterGroups: MasterGroup[] = [];
  selectedMasterGroup: MasterGroup | null | any = null;

  // Master items
  masterItems: MasterItem[] = [];
  filteredMasterItems: MasterItem[] = [];
  selectedMasterItem: MasterItem | null | any = null;

  // Form
  masterItemForm!: FormGroup;
  itemSearchTerm: string = "";

  currentAction = CLICKED_ACTION_ITEM.ADD;
  isFormDisabled = false;

  private destroy$ = new Subject<void>();
  constructor(private httpService: HttpService, private fb: FormBuilder) {}

  ngOnInit(): void {
    this.loadMasterGroups();
    this.initForm();
  }

  /** Initialise reactive form */
  initForm(): void {
    this.masterItemForm = this.fb.group({
      display_label: ["", Validators.required],
      description: [""],
    });
  }

  /** Load mock master groups (replace with API) */
  loadMasterGroups(): void {
    // Example static data — replace with API call
    this.masterGroups = [
      { id: 1, display_label: "Team" },
      { id: 2, display_label: "Department" },
      { id: 3, display_label: "Category" },
    ];

    return;
    this.httpService.get("/master/get-all").subscribe({
      next: (response: any) => {
        this.masterGroups = response?.data.sort((a: any, b: any) =>
          a.display_label.localeCompare(b.display_label)
        );
      },
      error: (error) => console.error("Error loading master groups", error),
    });
  }

  /** Select a master group and load its items */
  selectMasterGroup(group: MasterGroup): void {
    this.selectedMasterGroup = group;
    this.loadMasterItemsByGroup(group.id);
    this.resetItemForm();
  }

  /** Load master items (replace with API) */
  loadMasterItemsByGroup(groupId: number) {
    this.masterItems = [
      {
        id: 101,
        display_label: "Item A",
        description: "First",
        isSelected: false,
      },
      {
        id: 102,
        display_label: "Item B",
        description: "Second",
        isSelected: true,
      },
    ];
    this.filteredMasterItems = [...this.masterItems];
    return;
    this.masterItems = [];
    this.filteredMasterItems = [];
    this.httpService
      .get(`${API_PATH.GET_ALL_MASTER_BY_TYPE}/${groupId}`)
       .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.loader.stop())
      )
      .subscribe({
        next: (response: any) => {
          this.masterItems = (response?.data || []).map((item: any) => ({
            ...item,
            isSelected: item.activeStatus,
          }));
          this.filteredMasterItems = [...this.masterItems];
        },
        error: (error) => console.error("Error loading master items", error),
      });
  }

  /** Search filter */
  filterItems(): void {
    const term = this.itemSearchTerm.toLowerCase();
    this.filteredMasterItems = this.masterItems.filter((item) =>
      item.display_label.toLowerCase().includes(term)
    );
  }

  /** Select item for edit / status / delete */
  // Main entry when user clicks item action
  handleMasterItemAction(
    item: any,
    action: "edit" | "remove" | "status" | "view"
  ) {
    console.log(">>>item", item, action);
    this.selectedMasterItem = item;
    this.currentAction = action;
    switch (action) {
      case "edit":
        this.onEditForm();
        break;

      case "view":
        this.onViewForm();
        break;

      case "remove":
        this.onDeleteChildItem();
        break;

      case "status":
        this.toggleStatus();
        break;

      default:
        break;
    }
  }

  // Edit mode — enable form & load values
  onEditForm() {
    this.masterItemForm.enable();
    this.isFormDisabled = false;
    this.patchFormValues();
  }

  // View mode — disable form & load values
  onViewForm() {
    this.masterItemForm.disable();
    this.isFormDisabled = true;
    this.patchFormValues();
  }

  // Helper to populate the form
  patchFormValues() {
    if (this.selectedMasterItem) {
      //[or] this.masterItemForm.patchValue(this.selectedMasterItem);
      this.masterItemForm.patchValue({
        display_label: this.selectedMasterItem.display_label || "",
        description: this.selectedMasterItem.description || "",
      });
    }
  }

  onDeleteChildItem() {
    Swal.fire({
      title: "Are you sure?",
      text: "Do you really want to delete this item?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
    }).then((result) => {
      if (result.isConfirmed && this.selectedMasterItem?.id) {
        this.masterItems = this.masterItems.filter((i) => i.id !== item.id);
        // Call API to delete item here
        const payload = {
          ...this.getFormPayload(),
          activeStatus: "0",
          status: "0",
        };
        this.formUpdate(payload); // call delete api
      }
    });
  }

    toggleStatus(): void {
    this.selectedMasterItem.isSelected =
      !this.selectedMasterItem.isSelected;
    let payload = this.getFormPayload();
    payload = { ...payload, activeStatus: "0", status: "1" };
    this.formUpdate(payload); //Edit Form
  }

  getFormPayload() {
    return {
      ...this.masterItemForm.value,
      master_id: this.selectedMasterGroup?.id || 0,
      record_id:
        this.currentAction === CLICKED_ACTION_ITEM.ADD
          ? 0
          : this.selectedMasterItem?.id || 0,
      activeStatus: String(this.selectedMasterItem?.activeStatus ?? "1"),
      status: String(this.selectedMasterItem?.status ?? "1"),
    };
  }

  /** Add or update item */
  onSubmit(event: Event) {
    event.preventDefault();
    if (this.masterItemForm.invalid) return;

    const payload = this.getFormPayload(); //this.masterItemForm.value

    if (
      this.currentAction === CLICKED_ACTION_ITEM.ADD &&
      this.selectedMasterItem == null
    ) {
      this.formCreate(payload); // New Master Item
    } else {
      this.formUpdate(payload); // Edit Existing Item
    }
  }

  formCreate(payload: any) {
  this.httpService
      .post(API_PATH.CREATE_NEW_MASTER, payload)
       .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.loader.stop())
      )
      .subscribe({
        next: () => {
          this.alertService.showSuccess({
            message: "Master item created successfully",
          });
          this.resetItemForm();
          this.loadMasterItemsByGroup(this.selectedMasterGroup?.id);
        },
        error: (error) => {
          this.alertService.showError({
            message: error?.error?.message || "Error creating master item",
          });
        },
      });
  }

  formUpdate(payload: any) {
    if (!this.selectedMasterGroup) {
      this.alertService.showError({
        message: "Please select a Master Group first.",
      });
      return;
    }
    // Attach the master group ID to the payload
    payload.groupId = this.selectedMasterGroup.id;
    this.httpService
      .post(API_PATH.CREATE_NEW_MASTER, payload)
       .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.loader.stop())
      )
      .subscribe({
        next: (response) => {

          this.alertService.showSuccess({
            message: `Master item successfully updated.`,
          });

          this.resetItemForm();

          // Reload the list for the currently selected group
          this.loadMasterItemsByGroup(this.selectedMasterGroup.id);
        },
        error: (error) => {
          this.alertService.showError({
            message: error?.error?.message || DEFAULT_MESSAGE.ERROR,
          });
        },
      });

  }

  /** Reset form */
  resetItemForm() {
    this.selectedMasterItem = null;
    this.currentAction = CLICKED_ACTION_ITEM.ADD;
    this.masterItemForm.reset();
    this.isFormDisabled = false;
    this.masterItemForm.enable();
  }

    ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
