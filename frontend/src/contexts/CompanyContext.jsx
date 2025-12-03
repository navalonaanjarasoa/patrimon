import React, { createContext, useContext, useState, useEffect } from 'react';
import { companyService } from '../services';
import { toast } from 'react-hot-toast';
import { useAuth } from './AuthContext';

const CompanyContext = createContext();

export const useCompany = () => {
  const context = useContext(CompanyContext);
  if (!context) {
    throw new Error('useCompany must be used within a CompanyProvider');
  }
  return context;
};

export const CompanyProvider = ({ children }) => {
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const { isAuthenticated } = useAuth();

  useEffect(() => {
    // Fetch companies when authentication state becomes true.
    // Also clear companies when user logs out.
    if (isAuthenticated) {
      fetchCompanies();
    } else {
      setCompanies([]);
      setSelectedCompany(null);
      localStorage.removeItem('selectedCompanyId');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const fetchCompanies = async () => {
    try {
      setIsLoading(true);
      const response = await companyService.getAll();
      const companyList = Array.isArray(response) 
        ? response 
        : (response?.data || []);
      setCompanies(companyList);
      
      // Auto-select first company if available
      const savedCompanyId = localStorage.getItem('selectedCompanyId');
      if (savedCompanyId) {
        const saved = companyList.find(c => c.id === savedCompanyId);
        if (saved) {
          setSelectedCompany(saved);
        } else if (companyList.length > 0) {
          setSelectedCompany(companyList[0]);
          localStorage.setItem('selectedCompanyId', companyList[0].id);
        }
      } else if (companyList.length > 0) {
        setSelectedCompany(companyList[0]);
        localStorage.setItem('selectedCompanyId', companyList[0].id);
      }
    } catch (error) {
      console.error('Error fetching companies:', error);
      // Don't show error toast if user is not authenticated
      if (localStorage.getItem('token')) {
        toast.error('Erreur lors du chargement des entreprises');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const selectCompany = (company) => {
    setSelectedCompany(company);
    localStorage.setItem('selectedCompanyId', company.id);
  };

  return (
    <CompanyContext.Provider
      value={{
        companies,
        selectedCompany,
        selectCompany,
        isLoading,
        refreshCompanies: fetchCompanies,
      }}
    >
      {children}
    </CompanyContext.Provider>
  );
};
