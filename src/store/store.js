import { configureStore, createSlice } from '@reduxjs/toolkit';

const initialState = {
  records: [],
  attendance: [],
  kpis: null,
  leaveSummary: [],
  disciplineSummary: [],
  minDate: null,
  maxDate: null,
  csvLoaded: false,
  csvFileName: '',
  currentPage: 'dashboard',
  filters: {
    startDate: '',
    endDate: '',
    worker: '',
    project: '',
    search: '',
  },
};

const hrmsSlice = createSlice({
  name: 'hrms',
  initialState,
  reducers: {
    setData: (state, action) => {
      const { records, attendance, kpis, leaveSummary, disciplineSummary, minDate, maxDate, fileName } = action.payload;
      state.records = records;
      state.attendance = attendance;
      state.kpis = kpis;
      state.leaveSummary = leaveSummary;
      state.disciplineSummary = disciplineSummary;
      state.minDate = minDate;
      state.maxDate = maxDate;
      state.csvLoaded = true;
      state.csvFileName = fileName;
      state.filters.startDate = minDate;
      state.filters.endDate = maxDate;
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    setCurrentPage: (state, action) => {
      state.currentPage = action.payload;
    },
    resetData: (state) => {
      return { ...initialState };
    }
  },
});

export const { setData, setFilters, setCurrentPage, resetData } = hrmsSlice.actions;

export const store = configureStore({
  reducer: {
    hrms: hrmsSlice.reducer,
  },
});
