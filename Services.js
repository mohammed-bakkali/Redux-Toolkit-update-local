import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import baseURL from "../../api/BaseURL";

// ======================== Thunks ======================== //

//  Fetch All Services
export const fetchAllServices = createAsyncThunk(
  "services/fetchAll",
  async ({ page = 1, limit = 10, search = "", category } = {}, thunkAPI) => {
    try {
      const query = new URLSearchParams({ page, limit, search });
      if (category) query.append("category", category); // Only if it exists

      const response = await baseURL.get(`/api/v1/services?${query.toString()}`);
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || { message: "Erreur de chargement" }
      );
    }
  }
);

// Fetch Total Count of Services
export const fetchAllServicesCount = createAsyncThunk(
  "services/fetchAllCount",
  async (_, thunkAPI) => {
    try {
      const response = await baseURL.get("/api/v1/services?all=true");
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.response?.data || { message: "Erreur" });
    }
  }
);

//  Fetch All SVG Icons
export const fetchSvgIcons = createAsyncThunk(
  "services/fetchSvgIcons",
  async (_, thunkAPI) => {
    try {
      const response = await baseURL.get("/api/icons"); 
      return response.data; 
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || { message: "Erreur de chargement des icônes" }
      );
    }
  }
);

//  Create New Service
export const createService = createAsyncThunk(
  "services/create",
  async (serviceData, thunkAPI) => {
    try {
      const response = await baseURL.post(`/api/v1/services`, serviceData);
      return response.data;

    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Échec de création";
      return thunkAPI.rejectWithValue({ message });
    }
  }
);

// Update Service
export const updateService = createAsyncThunk(
  "services/updateService",
  async ({ id, updatedData }, thunkAPI) => {
    try {
      const response = await baseURL.put(`/api/v1/services/${id}`, updatedData);
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || { message: "Failed to update service" }
      );
    }
  }
);

//  Delete Service
export const deleteService = createAsyncThunk(
  "services/deleteService",
  async (id, thunkAPI) => {
    try {
      const response = await baseURL.delete(`/api/v1/services/${id}`);
      return { id, message: response.data.message };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || { message: "Échec de suppression du service" }
      );
    }
  }
);

// ======================== Slice ======================== //

const initialState = {
  items: [],
  loading: false,
  error: null,
  page: 1,
  totalPages: 1,
  total: 0,
  count: 0,
  limit: 10,
  createStatus: "idle", // idle | loading | success | error
  updateStatus: "idle",
  deleteStatus: "idle",
  svgIcons: [],
  svgIconsLoading: false,
  svgIconsError: null,
};

const servicesSlice = createSlice({
  name: "services",
  initialState,
  reducers: {
    resetCreateStatus: (state) => {
      state.createStatus = "idle";
      state.error = null;
    },
    resetUpdateServiceStatus: (state) => {
      state.updateStatus = "idle";
      state.error = null;
    },
    resetDeleteServiceStatus: (state) => {
      state.deleteStatus = "idle";
      state.error = null;
    },
  },

  extraReducers: (builder) => {
    builder
     // ================= Fetch Services ================= //
      .addCase(fetchAllServices.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllServices.fulfilled, (state, action) => {
        // I added the new item directly to the page 
        // The number happened
        // Total happened
        // TotalPages was calculated based on the limit.
        // Everything is refreshed instantly without any Fetch


        state.loading = false;
        state.items = action.payload.data || [];
        // state.patientsStats = action.payload.patientsStats;
        state.page = action.payload.page;
        state.totalPages = action.payload.totalPages || 1;
        state.total = action.payload.total || 0;
        state.count = action.payload.count || 0; // Number of items on the current page
        state.limit = action.meta.arg.limit || state.limit

      })
      .addCase(fetchAllServices.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || "Erreur de récupération des services";
      })

    // ================= SVG Icons ================= //
    .addCase(fetchSvgIcons.pending, (state) => {
      state.svgIconsLoading = true;
      state.svgIconsError = null;
    })
    .addCase(fetchSvgIcons.fulfilled, (state, action) => {
      state.svgIconsLoading = false;
      state.svgIcons = action.payload;
    })
    .addCase(fetchSvgIcons.rejected, (state, action) => {
      state.svgIconsLoading = false;
      state.svgIconsError = action.payload?.message || "Erreur de récupération des icônes";
    })

      // ================= Create Service ================= //
      .addCase(createService.pending, (state) => {
        // state.loading = true; A loading interface will appear (spinner/skeleton)
        state.createStatus = "loading";
      })
      .addCase(createService.fulfilled, (state, action) => {
         // state.loading = true; A loading interface will appear (spinner/skeleton)
        state.createStatus = "success";

        if (action.payload?.data) {
          // Add the new service at the top of the list
          state.items.unshift(action.payload.data);

          // Update the number of services on the current page
          state.count = state.items.length;

          // Increase the total number of services
          state.total = state.total + 1;

          // Update total pages (assuming each page has a limit of 10 items)
          state.totalPages = Math.ceil(state.total / state.limit);

        }
      })
      .addCase(createService.rejected, (state, action) => {
        // state.loading = false;
        state.createStatus = "error";
        state.error = action.payload?.message || "Échec de création du service";
      })

      // ================= Update Service ================= //
      .addCase(updateService.pending, (state) => {
        // state.loading = true;
        state.updateStatus = "loading";
      })
      .addCase(updateService.fulfilled, (state, action) => {
        // state.loading = false;
        state.updateStatus = "success";
      
        const updated = action.payload.data;
      
        // Update category if it exists in state
        if (state.serviceCategories && updated.category) {
          const fullCategory = state.serviceCategories.find(
            (cat) => cat._id === updated.category
          );
          if (fullCategory) {
            updated.category = fullCategory; 
          }
        }
      
        // Service update in the list
        const index = state.items.findIndex((s) => s._id === updated._id);
        if (index !== -1) {
          state.items[index] = {
            ...state.items[index],
            ...updated,
          };
        }
      })  
      .addCase(updateService.rejected, (state, action) => {
        // state.loading = false;
        state.updateStatus = "error";
        state.error = action.payload;
      })

      // ================= Delete Service ================= //
      .addCase(deleteService.pending, (state) => {
        // state.loading = true;
        state.deleteStatus = "loading";
      })
      .addCase(deleteService.fulfilled, (state, action) => {
        // state.loading = false;
        state.deleteStatus = "success";
      
        const id = action.payload.id;
        state.items = state.items.filter((s) => s._id !== id);
        // Update count
        state.count = state.items.length;
        // Update total
        state.total = state.total - 1;
        // Update totalPages
        state.totalPages = Math.ceil(state.total / state.limit);
      })   
      .addCase(deleteService.rejected, (state, action) => {
        state.loading = false;
        state.deleteStatus = "error";
        state.error = action.payload?.message || "Échec de suppression du service";
      })
},
});

export const {
  resetCreateStatus,
  resetUpdateServiceStatus,
  resetDeleteServiceStatus,
} = servicesSlice.actions;
export default servicesSlice.reducer;

