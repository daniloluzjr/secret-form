document.addEventListener('DOMContentLoaded', () => {
    const customerName = document.getElementById('customerName');
    const supervisorName = document.getElementById('supervisorName');
    const dateAdmitted = document.getElementById('dateAdmitted');
    const dateDischarged = document.getElementById('dateDischarged');
    const hospitalSummary = document.getElementById('hospitalSummary');
    const newDiagnoses = document.getElementById('newDiagnoses');
    const formDate = document.getElementById('formDate');
    const targetEmail = document.getElementById('targetEmail');
    const btnDownload = document.getElementById('btnDownloadPdf');
    const btnEmail = document.getElementById('btnSendEmail');

    const customerSigCanvas = document.getElementById('customerSigCanvas');
    const supervisorSigCanvas = document.getElementById('supervisorSigCanvas');
    const btnClearCustomerSig = document.getElementById('btnClearCustomerSig');
    const btnClearSupervisorSig = document.getElementById('btnClearSupervisorSig');

    // Date formatting DD/MM/YYYY
    const today = new Date();
    const formattedToday = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;
    if (formDate) formDate.value = formattedToday;

    function formatIsoDate(isoStr) {
        if (!isoStr) return '';
        const parts = isoStr.split('-');
        if (parts.length !== 3) return isoStr;
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }

    function getRadioVal(name) {
        const checked = document.querySelector(`input[name="${name}"]:checked`);
        return checked ? checked.value : '';
    }

    function formatYesNoWithDetails(radioName, detailInputId) {
        const yn = getRadioVal(radioName);
        const detailEl = document.getElementById(detailInputId);
        const detail = detailEl ? detailEl.value.trim() : '';
        if (yn && detail) return `<strong>${esc(yn)}</strong> &mdash; ${esc(detail)}`;
        if (yn) return `<strong>${esc(yn)}</strong>`;
        if (detail) return esc(detail);
        return '';
    }

    // Initialize Signature Pads
    let customerPad = null;
    let supervisorPad = null;

    function initPad(canvas) {
        if (!window.SignaturePad || !canvas) return null;
        const pad = new SignaturePad(canvas, {
            backgroundColor: 'rgba(255, 255, 255, 0)',
            penColor: 'rgb(0, 89, 82)',
            minWidth: 1.5,
            maxWidth: 3.5,
            throttle: 0
        });
        function resize() {
            const ratio = Math.max(window.devicePixelRatio || 1, 1);
            const wrapper = canvas.parentElement;
            if (wrapper) {
                const data = !pad.isEmpty() ? pad.toData() : null;
                const rect = wrapper.getBoundingClientRect();
                canvas.width = rect.width * ratio;
                canvas.height = (rect.height || 105) * ratio;
                canvas.getContext('2d').scale(ratio, ratio);
                pad.clear();
                if (data) {
                    pad.fromData(data);
                }
            }
        }
        window.addEventListener('resize', resize);
        window.addEventListener('orientationchange', () => setTimeout(resize, 150));
        resize();
        return pad;
    }

    customerPad = initPad(customerSigCanvas);
    supervisorPad = initPad(supervisorSigCanvas);

    if (btnClearCustomerSig) {
        btnClearCustomerSig.addEventListener('click', (e) => {
            if (e) e.preventDefault();
            if (customerPad) customerPad.clear();
        });
    }

    if (btnClearSupervisorSig) {
        btnClearSupervisorSig.addEventListener('click', (e) => {
            if (e) e.preventDefault();
            if (supervisorPad) supervisorPad.clear();
        });
    }

    function esc(text) {
        return String(text || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\n/g, '<br>');
    }

    const BASE = 'font-family:Inter,Arial,sans-serif;font-size:11.5px;line-height:1.45;color:#000;box-sizing:border-box;';
    const YELLOW = 'background-color:#f9e493;';
    const BORDER = 'border:0.6px solid #444;';

    // Build Single-Page A4 Portrait PDF Container (794px x 1120px)
    async function buildPdfContainer(data) {
        const customerSigHtml = data.customerSigUrl
            ? `<img src="${data.customerSigUrl}" style="height:46px;max-height:46px;width:auto;object-fit:contain;display:block;">`
            : `<span style="${BASE}color:#aaa;font-size:10px;font-style:italic;">(no signature)</span>`;

        const supervisorSigHtml = data.supervisorSigUrl
            ? `<img src="${data.supervisorSigUrl}" style="height:46px;max-height:46px;width:auto;object-fit:contain;display:block;">`
            : `<span style="${BASE}color:#aaa;font-size:10px;font-style:italic;">(no signature)</span>`;

        const html = `
        <div style="${BASE}width:794px;height:1120px;min-height:1120px;max-height:1120px;padding:30px 38px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;background:#fff;margin:0;overflow:hidden;position:relative;">
            <div>
                <!-- Logo -->
                <div style="display:flex;justify-content:flex-end;margin-bottom:10px;">
                    <img src="InisCare-logo.png" style="height:42px;width:auto;object-fit:contain;">
                </div>

                <!-- Title Banner -->
                <div style="${BASE}background-color:#005952;color:#fff;text-align:center;font-family:Outfit,sans-serif;font-size:15px;font-weight:700;padding:7px 10px;margin-bottom:14px;border-radius:2px;">
                    Hospital Discharge Form
                </div>

                <!-- Customer & Supervisor Info -->
                <table style="${BASE}${BORDER}width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:12px;">
                    <colgroup>
                        <col style="width:22%;">
                        <col style="width:28%;">
                        <col style="width:22%;">
                        <col style="width:28%;">
                    </colgroup>
                    <tr>
                        <td style="${BASE}${YELLOW}${BORDER}padding:6px 9px;font-weight:700;font-size:11px;">Customer Name:</td>
                        <td style="${BASE}${BORDER}padding:6px 9px;font-size:11px;">${esc(data.customerNameVal)}</td>
                        <td style="${BASE}${YELLOW}${BORDER}padding:6px 9px;font-weight:700;font-size:11px;">Supervisor:</td>
                        <td style="${BASE}${BORDER}padding:6px 9px;font-size:11px;">${esc(data.supervisorNameVal)}</td>
                    </tr>
                </table>

                <!-- Main Discharge Assessment Table -->
                <table style="${BASE}${BORDER}width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:16px;">
                    <colgroup>
                        <col style="width:48%;">
                        <col style="width:52%;">
                    </colgroup>
                    <tr>
                        <td style="${BASE}${YELLOW}${BORDER}padding:7px 10px;font-weight:600;font-size:11px;">Date admitted:</td>
                        <td style="${BASE}${BORDER}padding:7px 10px;font-size:11px;">${esc(data.admittedVal)}</td>
                    </tr>
                    <tr>
                        <td style="${BASE}${YELLOW}${BORDER}padding:7px 10px;font-weight:600;font-size:11px;">Date discharged:</td>
                        <td style="${BASE}${BORDER}padding:7px 10px;font-size:11px;">${esc(data.dischargedVal)}</td>
                    </tr>
                    <tr>
                        <td style="${BASE}${YELLOW}${BORDER}padding:7px 10px;font-weight:600;font-size:11px;">Did Customer attend rehab/respite/step down unit prior to discharge:</td>
                        <td style="${BASE}${BORDER}padding:7px 10px;font-size:11px;">${data.rehabHtml}</td>
                    </tr>
                    <tr>
                        <td style="${BASE}${YELLOW}${BORDER}padding:7px 10px;font-weight:600;font-size:11px;">New care plan required? (if yes please do full reassessment)</td>
                        <td style="${BASE}${BORDER}padding:7px 10px;font-size:11px;">${data.newCarePlanHtml}</td>
                    </tr>
                    <tr>
                        <td style="${BASE}${YELLOW}${BORDER}padding:7px 10px;font-weight:600;font-size:11px;">New risk assessments required? (If yes, please do full reassessment)</td>
                        <td style="${BASE}${BORDER}padding:7px 10px;font-size:11px;">${data.newRiskHtml}</td>
                    </tr>
                    <tr>
                        <td style="${BASE}${YELLOW}${BORDER}padding:7px 10px;font-weight:600;font-size:11px;">Pressure areas intact? (please do full skin integrity check)</td>
                        <td style="${BASE}${BORDER}padding:7px 10px;font-size:11px;">${data.pressureAreasHtml}</td>
                    </tr>
                    <tr>
                        <td style="${BASE}${YELLOW}${BORDER}padding:7px 10px;font-weight:600;font-size:11px;">Medication list changed? (If yes, please update medication list and falls risk assessment)</td>
                        <td style="${BASE}${BORDER}padding:7px 10px;font-size:11px;">${data.medListHtml}</td>
                    </tr>
                </table>

                <!-- Brief Summary of Hospitalisation -->
                <div style="margin-bottom:14px;">
                    <div style="${BASE}font-weight:700;font-size:11.5px;color:#005952;margin-bottom:4px;">Brief summary of hospitalisation:</div>
                    <div style="${BASE}${BORDER}padding:9px 11px;min-height:135px;max-height:160px;overflow:hidden;white-space:pre-wrap;background:#fff;font-size:11px;line-height:1.45;">${esc(data.summaryVal)}</div>
                </div>

                <!-- Any New Diagnoses -->
                <div style="margin-bottom:16px;">
                    <div style="${BASE}font-weight:700;font-size:11.5px;color:#005952;margin-bottom:4px;">Any new diagnoses:</div>
                    <div style="${BASE}${BORDER}padding:9px 11px;min-height:135px;max-height:160px;overflow:hidden;white-space:pre-wrap;background:#fff;font-size:11px;line-height:1.45;">${esc(data.diagnosesVal)}</div>
                </div>

                <!-- Signatures Section -->
                <div style="margin-top:8px;">
                    <div style="${BASE}font-weight:700;color:#005952;font-size:11.5px;margin-bottom:5px;border-bottom:1px solid #005952;padding-bottom:2px;">
                        Signatures &amp; Acknowledgement
                    </div>

                    <table style="${BASE}${BORDER}width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:10px;">
                        <colgroup>
                            <col style="width:50%;">
                            <col style="width:50%;">
                        </colgroup>
                        <tr>
                            <td style="${BASE}${YELLOW}${BORDER}padding:5px 9px;font-weight:700;font-size:10.5px;">Signed (Customer / NOK)</td>
                            <td style="${BASE}${YELLOW}${BORDER}padding:5px 9px;font-weight:700;font-size:10.5px;">Signed (Supervisor)</td>
                        </tr>
                        <tr>
                            <td style="${BASE}${BORDER}padding:8px 10px;height:66px;vertical-align:bottom;background:#fff;">
                                <div style="min-height:46px;display:flex;align-items:flex-end;">
                                    ${customerSigHtml}
                                </div>
                            </td>
                            <td style="${BASE}${BORDER}padding:8px 10px;height:66px;vertical-align:bottom;background:#fff;">
                                <div style="min-height:46px;display:flex;align-items:flex-end;">
                                    ${supervisorSigHtml}
                                </div>
                                <div style="font-size:10px;margin-top:4px;border-top:0.5px solid #cbd5e1;padding-top:3px;">
                                    Date: <strong>${esc(data.formDateVal)}</strong>
                                </div>
                            </td>
                        </tr>
                    </table>

                    <!-- Mandatory Note -->
                    <div style="${BASE}background:#fef3c7;border:0.8px solid #d97706;padding:7px 10px;text-align:center;font-weight:700;font-size:10.5px;color:#92400e;border-radius:2px;">
                        **Please note: a full reassessment must be completed for hospitalisations exceeding 1 month**
                    </div>
                </div>
            </div>

            <!-- Official A4 Footer -->
            <div style="display:flex;justify-content:space-between;font-size:8.5px;color:#777;border-top:0.5px solid #ccc;padding-top:5px;">
                <span>InisCare Hospital Discharge Form &bull; Confidential</span>
                <span>Official Record &bull; Page 1 of 1</span>
            </div>
        </div>`;

        const wrapper = document.createElement('div');
        wrapper.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:794px;overflow:hidden;pointer-events:none;opacity:0;';
        wrapper.innerHTML = html;
        document.body.appendChild(wrapper);

        const imgs = wrapper.querySelectorAll('img');
        await Promise.all(Array.from(imgs).map(img => {
            if (img.complete) return Promise.resolve();
            return new Promise(res => { img.onload = res; img.onerror = res; });
        }));

        return wrapper;
    }

    // Build PDF Blob and Metadata
    async function buildHospitalDischargePdfBlob() {
        const customerNameVal = (customerName && customerName.value.trim()) || '';
        const supervisorNameVal = (supervisorName && supervisorName.value.trim()) || '';
        const admittedVal = formatIsoDate(dateAdmitted ? dateAdmitted.value : '');
        const dischargedVal = formatIsoDate(dateDischarged ? dateDischarged.value : '');
        const summaryVal = (hospitalSummary && hospitalSummary.value.trim()) || '';
        const diagnosesVal = (newDiagnoses && newDiagnoses.value.trim()) || '';
        const formDateVal = (formDate && formDate.value) || formattedToday;
        const targetEmailVal = (targetEmail && targetEmail.value.trim()) || '';

        const customerSigUrl = (customerPad && !customerPad.isEmpty()) ? customerPad.toDataURL('image/png') : '';
        const supervisorSigUrl = (supervisorPad && !supervisorPad.isEmpty()) ? supervisorPad.toDataURL('image/png') : '';

        const data = {
            customerNameVal,
            supervisorNameVal,
            admittedVal,
            dischargedVal,
            rehabHtml: formatYesNoWithDetails('rehabAttended', 'rehabDetails'),
            newCarePlanHtml: formatYesNoWithDetails('newCarePlan', 'newCarePlanDetails'),
            newRiskHtml: formatYesNoWithDetails('newRiskAssessments', 'newRiskDetails'),
            pressureAreasHtml: formatYesNoWithDetails('pressureAreasIntact', 'pressureAreasDetails'),
            medListHtml: formatYesNoWithDetails('medListChanged', 'medListDetails'),
            summaryVal,
            diagnosesVal,
            formDateVal,
            customerSigUrl,
            supervisorSigUrl
        };

        const pdfWrapper = await buildPdfContainer(data);

        const safeDateStr = formattedToday.replace(/\//g, '-');
        const safeCustomerName = (customerNameVal || 'Customer').replace(/[^a-zA-Z0-9_-]+/g, '_');
        const fileName = `InisCare_Hospital_Discharge_${safeCustomerName}_${safeDateStr}.pdf`;

        const opt = {
            margin: 0,
            filename: fileName,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true, logging: false, scrollX: 0, scrollY: 0 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        const pdfBlob = await html2pdf().set(opt).from(pdfWrapper.firstElementChild).output('blob');

        if (pdfWrapper && pdfWrapper.parentNode) pdfWrapper.parentNode.removeChild(pdfWrapper);

        return {
            pdfBlob,
            fileName,
            customerNameVal: customerNameVal || 'Customer',
            supervisorNameVal: supervisorNameVal || 'Supervisor',
            admittedVal,
            dischargedVal,
            formDateVal,
            targetEmailVal
        };
    }

    // Action 1: Download / Share PDF
    async function handleDownloadPdf() {
        if (!btnDownload) return;
        const origHtml = btnDownload.innerHTML;
        btnDownload.disabled = true;
        btnDownload.innerHTML = `
            <svg class="spinner" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <circle cx="12" cy="12" r="10" stroke-dasharray="32" stroke-dashoffset="12"></circle>
            </svg>
            <span>Generating PDF...</span>`;

        try {
            const result = await buildHospitalDischargePdfBlob();
            if (!result) return;

            const { pdfBlob, fileName, customerNameVal, supervisorNameVal, admittedVal, dischargedVal, formDateVal, targetEmailVal } = result;

            if (window.deliverPdf) {
                await window.deliverPdf({
                    pdfBlob,
                    fileName,
                    formType: 'Hospital Discharge Form',
                    targetEmail: targetEmailVal,
                    metadata: {
                        'Customer': customerNameVal,
                        'Supervisor': supervisorNameVal,
                        'Date Admitted': admittedVal || 'Not specified',
                        'Date Discharged': dischargedVal || 'Not specified',
                        'Form Date': formDateVal,
                        'Target Email': targetEmailVal || 'Default Recipient'
                    },
                    origBtn: btnDownload,
                    origHtml: origHtml
                });
            } else {
                const url = URL.createObjectURL(pdfBlob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
            }
        } catch (err) {
            console.error('PDF generation error:', err);
            alert('Error generating Hospital Discharge PDF. Please try again.');
        } finally {
            btnDownload.innerHTML = origHtml;
            btnDownload.disabled = false;
        }
    }

    // Action 2: Send PDF by Email
    async function handleSendEmail() {
        if (!btnEmail) return;

        const targetEmailVal = (targetEmail && targetEmail.value.trim()) || '';
        if (!targetEmailVal) {
            alert('Please enter an email address in the field above to send this Hospital Discharge Form.');
            if (targetEmail) targetEmail.focus();
            return;
        }

        const emailDomain = targetEmailVal.toLowerCase().split('@')[1];
        if (!targetEmailVal.includes('@') || emailDomain !== 'iniscare.ie') {
            alert('Corporate Security Policy: Documents can only be sent to official InisCare email addresses (@iniscare.ie).');
            if (targetEmail) targetEmail.focus();
            return;
        }

        const origHtml = btnEmail.innerHTML;
        btnEmail.disabled = true;
        btnEmail.innerHTML = `
            <svg class="spinner" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <circle cx="12" cy="12" r="10" stroke-dasharray="32" stroke-dashoffset="12"></circle>
            </svg>
            <span>Sending Email...</span>`;

        try {
            const result = await buildHospitalDischargePdfBlob();
            if (!result) return;

            const { pdfBlob, fileName, customerNameVal, supervisorNameVal, admittedVal, dischargedVal, formDateVal } = result;

            const base64data = await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.readAsDataURL(pdfBlob);
            });

            const res = await fetch('/api/send-pdf', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    pdfBase64: base64data,
                    fileName: fileName,
                    formType: 'Hospital Discharge Form',
                    targetEmail: targetEmailVal,
                    metadata: {
                        'Customer': customerNameVal,
                        'Supervisor': supervisorNameVal,
                        'Date Admitted': admittedVal || 'Not specified',
                        'Date Discharged': dischargedVal || 'Not specified',
                        'Form Date': formDateVal,
                        'Target Email': targetEmailVal
                    }
                })
            });

            const resData = await res.json();
            if (res.ok && resData.success) {
                alert(`✅ Hospital Discharge Form PDF sent successfully to ${targetEmailVal}!`);
            } else {
                alert(`⚠️ Notice: Email delivery reported: ${resData.error || 'Server error'}. Please check your connection.`);
            }
        } catch (err) {
            console.error('Email send error:', err);
            alert('⚠️ Network error while sending email. You can still download the PDF directly.');
        } finally {
            btnEmail.innerHTML = origHtml;
            btnEmail.disabled = false;
        }
    }

    if (btnDownload) btnDownload.addEventListener('click', handleDownloadPdf);
    if (btnEmail) btnEmail.addEventListener('click', handleSendEmail);
});
