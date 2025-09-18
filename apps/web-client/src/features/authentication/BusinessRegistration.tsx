import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from "sonner";
import authService from '@/services/authService';
import { useNumbering } from '@/context/NumberingContext';
import { CreateEnterpriseInput } from '@bizsecure/shared';

interface FormState {
  name: string;
  email?: string;
  address?: string;
  phone?: string;
  ice?: string;
  rc?: string;
}

interface ErrorsState {
  name?: string;
  email?: string;
  address?: string;
  phone?: string;
  ice?: string;
  rc?: string;
  general?: string;
}

const BusinessRegistration = () => {
  const [formData, setFormData] = useState<FormState>({
    name: '',
    email: '',
    address: '',
    phone: '',
    ice: '',
    rc: ''
  });
  const [errors, setErrors] = useState<ErrorsState>({});
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  
  // Wrap the useNumbering hook in a try-catch to handle the case where the NumberingProvider is not available
  let createDefaultFormats: ((prefix: string) => Promise<void>) | undefined;
  try {
    const numberingContext = useNumbering();
    createDefaultFormats = numberingContext.createDefaultFormats;
  } catch (error) {
    console.error("NumberingProvider not available:", error);
    // We'll handle this case in the handleSubmit function
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});

    try {
      // Ensure name is not undefined for EnterpriseRegisterRequest
      const enterpriseData: CreateEnterpriseInput = {
        name: formData.name || '', // Ensure name is not undefined
        email: formData.email,
        address: formData.address,
        phone: formData.phone,
        ice: formData.ice,
        rc: formData.rc
      };

      const response = await authService.registerEnterprise(enterpriseData);
      
      // Create default numbering formats based on enterprise name
      if (createDefaultFormats) {
        try {
          await createDefaultFormats(formData.name);
        } catch (error) {
          console.error("Error creating numbering formats:", error);
          // Continue with registration process even if format creation fails
          // The formats will be created with defaults later when needed
        }
      } else {
        console.log("Skipping numbering format creation - NumberingProvider not available");
      }
      
      toast("Entreprise créée avec succès", {
        description: "Vous pouvez maintenant créer votre compte utilisateur.",
      });

      // Navigate to register with enterpriseId
      navigate(`/register?enterpriseId=${response.enterpriseId}`);
    } catch (error) {
      console.error("Error registering business:", error);
      toast("Erreur d'inscription", {
        description: error instanceof Error ? error.message : "Une erreur est survenue lors de l'inscription. Veuillez réessayer.",
      });
      
      // Handle validation errors
      if (error instanceof Error && error.message.includes("validation")) {
        setErrors({ ...errors, general: error.message });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto mt-10">
      <div className="w-full max-w-md mx-auto bg-white p-8 border border-gray-200 rounded shadow-md">
        <h2 className="text-2xl font-semibold mb-6 text-gray-700">
          Inscription de l'entreprise
        </h2>
        {errors.general && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">
            <strong className="font-bold">Erreur:</strong>
            <span className="block sm:inline">{errors.general}</span>
          </div>
        )}
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="name">
              Nom de l'entreprise
            </label>
            <input
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              id="name"
              type="text"
              placeholder="Nom de l'entreprise"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
            />
            {errors.name && <p className="text-red-500 text-xs italic">{errors.name}</p>}
          </div>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="email">
              Email
            </label>
            <input
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              id="email"
              type="email"
              placeholder="Email"
              name="email"
              value={formData.email || ''}
              onChange={handleChange}
            />
            {errors.email && <p className="text-red-500 text-xs italic">{errors.email}</p>}
          </div>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="address">
              Adresse
            </label>
            <input
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              id="address"
              type="text"
              placeholder="Adresse"
              name="address"
              value={formData.address || ''}
              onChange={handleChange}
            />
            {errors.address && <p className="text-red-500 text-xs italic">{errors.address}</p>}
          </div>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="phone">
              Téléphone
            </label>
            <input
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              id="phone"
              type="text"
              placeholder="Téléphone"
              name="phone"
              value={formData.phone || ''}
              onChange={handleChange}
            />
            {errors.phone && <p className="text-red-500 text-xs italic">{errors.phone}</p>}
          </div>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="ice">
              ICE
            </label>
            <input
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              id="ice"
              type="text"
              placeholder="ICE"
              name="ice"
              value={formData.ice || ''}
              onChange={handleChange}
            />
            {errors.ice && <p className="text-red-500 text-xs italic">{errors.ice}</p>}
          </div>
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="rc">
              RC
            </label>
            <input
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              id="rc"
              type="text"
              placeholder="RC"
              name="rc"
              value={formData.rc || ''}
              onChange={handleChange}
            />
            {errors.rc && <p className="text-red-500 text-xs italic">{errors.rc}</p>}
          </div>
          <div className="flex items-center justify-between">
            <button
              className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
              type="submit"
              disabled={isLoading}
            >
              {isLoading ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BusinessRegistration;
