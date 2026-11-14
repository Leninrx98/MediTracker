import { useState } from 'react';
import { X, UserCheck, Phone, Stethoscope, DollarSign } from 'lucide-react';
import { ConsultasStorageService } from '../../core/db/consultasStorage';
import { CurrencyService } from '../../core/currency/currencyService';

export default function ModalNuevaConsulta({ isOpen, onClose, onConsultaAgregada }) {
  const [medico, setMedico] = useState('');
  const [especialidad, setEspecialidad] = useState('');
  const [telefono, setTelefono] = useState('');
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('');
  const [motivo, setMotivo] = useState('');
  const [costo, setCosto] = useState('');
  const [moneda, setMoneda] = useState('USD_BCV'); // Por defecto

  if (!isOpen) return null;

  const montoNumerico = parseFloat(costo) || 0;
  let equivalente = null;

  if (montoNumerico > 0) {
    if (moneda === 'VES') {
      const usdRef = CurrencyService.convertFromVes(montoNumerico, 'USD_BCV');
      if (usdRef > 0) equivalente = `≈ $ ${CurrencyService.formatVes(usdRef)} (BCV)`;
    } else {
      const ves = CurrencyService.convertToVes(montoNumerico, moneda);
      if (ves > 0) equivalente = `≈ Bs. ${CurrencyService.formatVes(ves)}`;
    }
  }

const handleSubmit = (e) => {
    e.preventDefault();
    if (!medico.trim() || !especialidad.trim()) return;

    const montoGuardar = montoNumerico > 0 ? montoNumerico : null;
    let montoUsd = null;
    let montoVes = null;
    let tasaAplicada = null;
    let fechaTasa = null;

    if (montoGuardar !== null) {
      const tasas = CurrencyService.getTasas();
      if (moneda === 'VES') {
        montoVes = montoGuardar;
        montoUsd = CurrencyService.convertFromVes(montoGuardar, 'USD_BCV');
        tasaAplicada = tasas.USD_BCV?.valor || null;
        fechaTasa = tasas.USD_BCV?.fecha || null;
      } else {
        montoVes = CurrencyService.convertToVes(montoGuardar, moneda);
        montoUsd = moneda === 'USD_BCV' ? montoGuardar : CurrencyService.convertFromVes(montoVes, 'USD_BCV');
        tasaAplicada = tasas[moneda]?.valor || null;
        fechaTasa = tasas[moneda]?.fecha || null;
      }
    }

    ConsultasStorageService.saveConsulta({
      medico,
      especialidad,
      telefono,
      fecha,
      hora,
      motivo,
      costo: montoGuardar,
      moneda: montoGuardar !== null ? moneda : null,
      montoUsd,
      montoVes,
      tasaAplicada,
      fechaTasa,
      fechaRegistroISO: new Date().toISOString()
    });

    setMedico('');
    setEspecialidad('');
    setTelefono('');
    setFecha('');
    setHora('');
    setMotivo('');
    setCosto('');
    setMoneda('USD_BCV');

    onConsultaAgregada();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 w-full max-w-sm rounded-2xl p-5 shadow-xl border border-gray-100 dark:border-gray-700 transition-colors max-h-[90vh] overflow-y-auto no-scrollbar">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
            <Stethoscope size={20} />
            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">Nueva Cita / Médico</h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Campos básicos omitidos por brevedad visual, pégalos todos */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Nombre del Médico</label>
            <div className="relative">
              <UserCheck className="absolute left-3 top-2.5 text-gray-400" size={16} />
              <input type="text" placeholder="Ej. Dr. Roberto Mendoza" value={medico} onChange={(e) => setMedico(e.target.value)} className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500" required />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Especialidad</label>
            <input type="text" placeholder="Ej. Cardiología" value={especialidad} onChange={(e) => setEspecialidad(e.target.value)} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500" required />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Fecha</label>
              <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="w-full px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Hora</label>
              <input type="time" value={hora} onChange={(e) => setHora(e.target.value)} className="w-full px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>

          {/* Selector Multimoneda Actualizado */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400">
                Costo (Opcional)
              </label>
              {equivalente && (
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  {equivalente}
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <select
                value={moneda}
                onChange={(e) => setMoneda(e.target.value)}
                className="px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs font-bold bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 w-32"
              >
                <option value="USD_BCV">USD (BCV)</option>
                <option value="EUR_BCV">EUR (BCV)</option>
                <option value="VES">Bs. (VES)</option>
              </select>
              <div className="relative flex-1">
                <DollarSign className="absolute left-2.5 top-2.5 text-gray-400" size={15} />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={costo}
                  onChange={(e) => setCosto(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Teléfono</label>
            <div className="relative">
              <Phone className="absolute left-3 top-2.5 text-gray-400" size={16} />
              <input type="tel" placeholder="Ej. +58 412..." value={telefono} onChange={(e) => setTelefono(e.target.value)} className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Motivo</label>
            <textarea rows="2" value={motivo} onChange={(e) => setMotivo(e.target.value)} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"></textarea>
          </div>

          <div className="pt-2 flex gap-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition">
              Cancelar
            </button>
            <button type="submit" className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition shadow-sm">
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}