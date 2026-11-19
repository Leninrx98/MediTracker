import { useState, useEffect } from 'react';
import { X, UserCheck, Phone, Stethoscope } from 'lucide-react';
import { ConsultasStorageService } from '../../core/db/consultasStorage';
import { CurrencyService, getHoyISO } from '../../core/currency/currencyService';
import { CatalogoService } from '../../core/db/catalogoService';
import SelectorCostoBcv from '../shared/SelectorCostoBcv';

export default function ModalNuevaConsulta({ isOpen, onClose, onConsultaAgregada }) {
  const [medico, setMedico] = useState('');
  const [especialidad, setEspecialidad] = useState('');
  const [telefono, setTelefono] = useState('');
  const [fecha, setFecha] = useState(getHoyISO());
  const [hora, setHora] = useState('');
  const [motivo, setMotivo] = useState('');

  // Estados financieros con tasa histórica / diaria
  const [moneda, setMoneda] = useState('USD_BCV');
  const [montoBs, setMontoBs] = useState('');
  const [tasaBcv, setTasaBcv] = useState('');
  const [montoDivisa, setMontoDivisa] = useState('');

  useEffect(() => {
    if (isOpen) {
      const hoy = getHoyISO();
      setFecha(hoy);
      setMoneda('USD_BCV');
      setMontoBs('');
      setMontoDivisa('');
      const info = CurrencyService.getTasaParaFecha('USD_BCV', hoy);
      setTasaBcv(info.valor > 0 ? info.valor.toString() : '');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTipoMonedaChange = (nuevaMoneda) => {
    setMoneda(nuevaMoneda);
    const info = CurrencyService.getTasaParaFecha(nuevaMoneda, fecha || getHoyISO());
    if (info.valor > 0) {
      setTasaBcv(info.valor.toString());
      if (montoDivisa && parseFloat(montoDivisa) > 0) {
        setMontoBs((parseFloat(montoDivisa) * info.valor).toFixed(2));
      } else if (montoBs && parseFloat(montoBs) > 0) {
        setMontoDivisa((parseFloat(montoBs) / info.valor).toFixed(2));
      }
    }
  };

  const handleBsChange = (val) => {
    setMontoBs(val);
    if (val && tasaBcv && parseFloat(tasaBcv) > 0) {
      setMontoDivisa((parseFloat(val) / parseFloat(tasaBcv)).toFixed(2));
    }
  };

  const handleTasaChange = (val) => {
    setTasaBcv(val);
    if (montoBs && val && parseFloat(val) > 0) {
      setMontoDivisa((parseFloat(montoBs) / parseFloat(val)).toFixed(2));
    } else if (montoDivisa && val && parseFloat(val) > 0) {
      setMontoBs((parseFloat(montoDivisa) * parseFloat(val)).toFixed(2));
    }
  };

  const handleDivisaChange = (val) => {
    setMontoDivisa(val);
    if (val && tasaBcv && parseFloat(tasaBcv) > 0) {
      setMontoBs((parseFloat(val) * parseFloat(tasaBcv)).toFixed(2));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!medico.trim() || !especialidad.trim()) return;

    const numDivisa = parseFloat(montoDivisa) || 0;
    const numBs = parseFloat(montoBs) || 0;
    const numTasa = parseFloat(tasaBcv) || 0;
    const tieneCosto = numDivisa > 0 || numBs > 0;

    if (tieneCosto && numTasa > 0) {
      CurrencyService.setTasaManual(moneda, numTasa, fecha || getHoyISO());
    }

    const montoUsd =
      moneda === 'USD_BCV'
        ? numDivisa
        : numTasa > 0 && numBs > 0
          ? CurrencyService.convertFromVes(numBs, 'USD_BCV')
          : numDivisa;

    ConsultasStorageService.saveConsulta({
      medico: CatalogoService.normalizarTexto(medico),
      especialidad: CatalogoService.normalizarTexto(especialidad),
      telefono: telefono.trim(),
      fecha,
      hora,
      motivo: motivo.trim(),
      costo: tieneCosto ? numDivisa : null,
      moneda: tieneCosto ? moneda : null,
      montoUsd: tieneCosto ? Number(montoUsd.toFixed(2)) : null,
      montoVes: tieneCosto ? Number(numBs.toFixed(2)) : null,
      tasaAplicada: tieneCosto && numTasa > 0 ? numTasa : null,
      fechaTasa: fecha || getHoyISO(),
      fechaRegistroISO: new Date().toISOString()
    });

    setMedico('');
    setEspecialidad('');
    setTelefono('');
    setHora('');
    setMotivo('');
    setMontoBs('');
    setMontoDivisa('');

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
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Nombre del Médico</label>
            <div className="relative">
              <UserCheck className="absolute left-3 top-2.5 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Ej. Dr. Roberto Mendoza"
                value={medico}
                onChange={(e) => setMedico(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Especialidad</label>
            <input
              type="text"
              placeholder="Ej. Cardiología"
              value={especialidad}
              onChange={(e) => setEspecialidad(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Fecha de Consulta</label>
              <input
                type="date"
                value={fecha}
                onChange={(e) => {
                  const nuevaFecha = e.target.value;
                  setFecha(nuevaFecha);
                  const info = CurrencyService.getTasaParaFecha(moneda, nuevaFecha || getHoyISO());
                  if (info.valor > 0) handleTasaChange(info.valor.toString());
                }}
                className="w-full px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Hora</label>
              <input
                type="time"
                value={hora}
                onChange={(e) => setHora(e.target.value)}
                className="w-full px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Bloque Unificado de Costo, Fecha y Tasa BCV */}
          <SelectorCostoBcv
            tipoMoneda={moneda}
            onTipoMonedaChange={handleTipoMonedaChange}
            fechaReferencia={fecha}
            ocultarSelectorFecha={true}
            montoBs={montoBs}
            onMontoBsChange={handleBsChange}
            tasaBcv={tasaBcv}
            onTasaBcvChange={handleTasaChange}
            montoDivisa={montoDivisa}
            onMontoDivisaChange={handleDivisaChange}
          />

          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Teléfono</label>
            <div className="relative">
              <Phone className="absolute left-3 top-2.5 text-gray-400" size={16} />
              <input
                type="tel"
                placeholder="Ej. +58 412..."
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Motivo</label>
            <textarea
              rows="2"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            ></textarea>
          </div>

          <div className="pt-2 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition shadow-sm"
            >
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}