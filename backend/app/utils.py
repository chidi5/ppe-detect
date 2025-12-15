import io
from datetime import datetime
from PIL import Image # type: ignore
from reportlab.lib.pagesizes import A4 # type: ignore
from reportlab.lib.units import inch # type: ignore
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle # type: ignore
from reportlab.lib import colors # type: ignore
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image as RLImage, Table, TableStyle # type: ignore
from reportlab.lib.enums import TA_CENTER, TA_LEFT # type: ignore
from typing import List, Dict


def generate_pdf_report(
    image_bytes: bytes,
    detections: List[Dict],
    analysis: Dict,
    location: str = "Not specified",
    inspector: str = "Not specified"
) -> bytes:
    buffer = io.BytesIO()

    doc = SimpleDocTemplate(
        buffer,
        pageSize=A4,
        rightMargin=0.5 * inch,
        leftMargin=0.5 * inch,
        topMargin=0.5 * inch,
        bottomMargin=0.5 * inch
    )

    elements = []
    styles = getSampleStyleSheet()

    # Title
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Title'],
        fontSize=24,
        textColor=colors.HexColor('#1e40af'),
        spaceAfter=20,
        alignment=TA_CENTER,
        fontName='Helvetica-Bold'
    )
    elements.append(Paragraph("PPE SAFETY INSPECTION REPORT", title_style))
    elements.append(Spacer(1, 0.2 * inch))

    # Timestamp
    timestamp_style = ParagraphStyle(
        'Timestamp',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.grey,
        alignment=TA_CENTER
    )
    timestamp = Paragraph(
        f"Generated on: {datetime.now().strftime('%B %d, %Y at %H:%M:%S')}",
        timestamp_style
    )
    elements.append(timestamp)
    elements.append(Spacer(1, 0.3 * inch))

    # Risk Level Banner
    risk_colors = {
        "LOW": colors.green,
        "MEDIUM": colors.orange,
        "HIGH": colors.red
    }
    risk_level = analysis.get('risk_level', 'LOW')
    risk_style = ParagraphStyle(
        'Risk',
        parent=styles['Normal'],
        fontSize=16,
        textColor=colors.white,
        backColor=risk_colors.get(risk_level, colors.grey),
        spaceAfter=10,
        alignment=TA_CENTER,
        fontName='Helvetica-Bold'
    )
    risk_text = Paragraph(f"RISK LEVEL: {risk_level}", risk_style)
    elements.append(risk_text)
    elements.append(Spacer(1, 0.05 * inch))
    
    summary_style = ParagraphStyle(
        'Summary',
        parent=styles['Normal'],
        fontSize=12,
        alignment=TA_CENTER,
        textColor=colors.HexColor('#4a5568')
    )
    elements.append(Paragraph(analysis.get('summary', ''), summary_style))
    elements.append(Spacer(1, 0.3 * inch))

    # Inspection Details
    details_style = ParagraphStyle(
        'SectionHeader',
        parent=styles['Heading2'],
        textColor=colors.HexColor('#1e40af'),
        fontSize=14,
        spaceAfter=10,
        alignment=TA_LEFT,
        fontName='Helvetica-Bold'
    )
    elements.append(Paragraph("Inspection Details", details_style))
    
    compliance_status = "✓ COMPLIANT" if analysis.get('compliant', False) else "✗ NON-COMPLIANT"
    compliance_color = colors.green if analysis.get('compliant', False) else colors.red
    
    details_data = [
        ["Field", "Value"],
        ["Location", location],
        ["Inspector", inspector],
        ["Date", datetime.now().strftime('%Y-%m-%d')],
        ["Time", datetime.now().strftime('%H:%M:%S')],
        ["Compliance Status", compliance_status]
    ]
    
    details_table = Table(details_data, colWidths=[2.5 * inch, 4 * inch])
    details_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1e40af')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 12),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('TOPPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f7fafc')),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey),
        ('FONTSIZE', (0, 1), (-1, -1), 10),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f7fafc')]),
    ]))
    elements.append(details_table)
    elements.append(Spacer(1, 0.3 * inch))

    # Detection Summary
    elements.append(Paragraph("Detection Summary", details_style))
    
    persons = analysis.get('persons', 0)
    helmets = analysis.get('helmets', 0)
    no_helmets = analysis.get('no_helmets', 0)
    vests = analysis.get('vests', 0)
    no_vests = analysis.get('no_vests', 0)
    
    summary_data = [
        ["Category", "Count"],
        ["Total Persons Detected", str(persons)],
        ["Helmets Detected", str(helmets)],
        ["Persons Without Helmets", str(no_helmets)],
        ["Safety Vests Detected", str(vests)],
        ["Persons Without Vests", str(no_vests)],
        ["Total Detections", str(len(detections))]
    ]
    
    summary_table = Table(summary_data, colWidths=[3.5 * inch, 2 * inch])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1e40af')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (0, -1), 'LEFT'),
        ('ALIGN', (1, 0), (1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 12),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('TOPPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f7fafc')),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey),
        ('FONTSIZE', (0, 1), (-1, -1), 10),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f7fafc')]),
    ]))
    elements.append(summary_table)
    elements.append(Spacer(1, 0.3 * inch))

    # Violations
    violations = analysis.get('violations', [])
    if violations:
        elements.append(Paragraph("⚠ Violations Detected", details_style))
        for i, violation in enumerate(violations, start=1):
            violation_style = ParagraphStyle(
                'Violation',
                parent=styles['Normal'],
                fontSize=10,
                textColor=colors.HexColor('#c53030'),
                leftIndent=20
            )
            elements.append(Paragraph(f"{i}. {violation}", violation_style))
        elements.append(Spacer(1, 0.2 * inch))

    # Recommendations
    recommendations = analysis.get('recommendations', [])
    if recommendations:
        elements.append(Paragraph("📋 Recommendations", details_style))
        for i, rec in enumerate(recommendations, start=1):
            rec_style = ParagraphStyle(
                'Recommendation',
                parent=styles['Normal'],
                fontSize=10,
                leftIndent=20
            )
            elements.append(Paragraph(f"{i}. {rec}", rec_style))
        elements.append(Spacer(1, 0.3 * inch))

    # Image Section
    try:
        img = Image.open(io.BytesIO(image_bytes))
        # Resize maintaining aspect ratio
        max_width = 5 * inch
        max_height = 4 * inch
        img.thumbnail((int(max_width * 2), int(max_height * 2)), Image.Resampling.LANCZOS)
        
        img_buffer = io.BytesIO()
        img.save(img_buffer, format='JPEG', quality=85)
        img_buffer.seek(0)
        
        # Calculate dimensions to fit page
        aspect = img.width / img.height
        if aspect > 1:
            width = max_width
            height = max_width / aspect
        else:
            height = max_height
            width = max_height * aspect
        
        elements.append(Paragraph("Inspection Image", details_style))
        rl_image = RLImage(img_buffer, width=width, height=height)
        elements.append(rl_image)
    except Exception as e:
        print(f"Error adding image to PDF: {e}")
        elements.append(Paragraph("Image could not be added to report", styles['Normal']))

    elements.append(Spacer(1, 0.5 * inch))

    # Footer
    footer_style = ParagraphStyle(
        'Footer',
        parent=styles['Italic'],
        fontSize=8,
        textColor=colors.grey,
        alignment=TA_CENTER
    )
    elements.append(Paragraph("Generated by PPE Detection System", footer_style))

    # Build PDF
    doc.build(elements)
    pdf = buffer.getvalue()
    buffer.close()
    
    return pdf