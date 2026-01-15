import React, { useState, useEffect, useRef } from 'react'
import { Shape, Group } from 'react-konva'

function WallArea({
  id,
  points,
  baseFill,
  isSelected,
  selectedTile,
  groutColor,
  groutSize,
  tilt,
  rotationAngle = 0,
  perspectiveStrength = 0.03,
  onClick,
}) {
  const [isHovered, setIsHovered] = useState(false)
  const [patternImage, setPatternImage] = useState(null)
  const shapeRef = useRef(null)

  // Create a tile pattern image whenever tile, grout color, or size changes
  useEffect(() => {
    if (selectedTile && selectedTile.image) {
      // Load the tile image
      const tileImg = new window.Image()
      tileImg.crossOrigin = 'anonymous'
      
      tileImg.onload = () => {
        // Calculate tile size (landscape orientation - wider than tall)
        const tileWidth = 120  // Landscape width
        const tileHeight = 80  // Landscape height
        const patternWidth = tileWidth + groutSize * 2
        const patternHeight = tileHeight + groutSize * 2
        
        // Always create pattern image (works for both normal and rotated walls)
        const canvas = document.createElement('canvas')
        canvas.width = patternWidth
        canvas.height = patternHeight
        const ctx = canvas.getContext('2d')

        // Fill with grout color
        ctx.fillStyle = groutColor
        ctx.fillRect(0, 0, patternWidth, patternHeight)

        // Draw tile image (with grout spacing, landscape orientation)
        ctx.drawImage(
          tileImg,
          groutSize,
          groutSize,
          tileWidth,
          tileHeight
        )

        // Convert canvas to image for pattern
        const patternImg = new window.Image()
        patternImg.onload = () => {
          setPatternImage(patternImg)
        }
        patternImg.src = canvas.toDataURL()
      }
      
      tileImg.onerror = () => {
        console.error('Failed to load tile image:', selectedTile.image)
        setPatternImage(null)
      }
      
      tileImg.src = selectedTile.image
    } else {
      setPatternImage(null)
    }
  }, [selectedTile, groutColor, groutSize])

  // Determine fill color/style
  const getFill = () => {
    if (patternImage) {
      return undefined // Pattern will be used via fillPatternImage
    }
    if (isHovered) {
      return '#c0c0c0' // Highlight color
    }
    return baseFill
  }

  // Apply 3D perspective transform to points for inward rotation effect
  const getPerspectivePoints = () => {
    if (rotationAngle === 0) {
      return points // No transformation needed
    }

    const xCoords = points.filter((_, i) => i % 2 === 0)
    const yCoords = points.filter((_, i) => i % 2 === 1)
    const minX = Math.min(...xCoords)
    const maxX = Math.max(...xCoords)
    const minY = Math.min(...yCoords)
    const maxY = Math.max(...yCoords)
    const wallHeight = maxY - minY
    const wallWidth = maxX - minX

    // For 3D perspective: top edge moves inward, bottom stays in place
    // Convert rotation angle to perspective offset (inward movement)
    // Higher angle = more inward tilt
    const perspectiveOffset = (rotationAngle * wallWidth) / 180 // Adjust divisor to control strength

    // Transform points: top edge moves inward (left), bottom stays in place
    // For right wall: right edge (maxX) moves left, left edge (minX) stays fixed
    return points.map((coord, index) => {
      if (index % 2 === 0) {
        // X coordinate
        const y = points[index + 1]
        // Check if this is a right edge point (close to maxX)
        const isRightEdge = Math.abs(coord - maxX) < 10 // Small tolerance for floating point
        if (isRightEdge) {
          // Calculate normalized Y position (0 = top, 1 = bottom)
          const normalizedY = (y - minY) / wallHeight
          // Top points (normalizedY=0) move more inward, bottom (normalizedY=1) stays
          const moveAmount = perspectiveOffset * (1 - normalizedY)
          return coord - moveAmount
        }
        // Left edge and other points stay in place
        return coord
      } else {
        // Y coordinate stays the same
        return coord
      }
    })
  }

  const transformedPoints = getPerspectivePoints()

  return (
    <Shape
      ref={shapeRef}
      sceneFunc={(context, shape) => {
        // Draw the polygon path with perspective transform
        context.beginPath()
        context.moveTo(transformedPoints[0], transformedPoints[1])
        for (let i = 2; i < transformedPoints.length; i += 2) {
          context.lineTo(transformedPoints[i], transformedPoints[i + 1])
        }
        context.closePath()

          // Apply fill
          if (patternImage) {
            // Use pattern fill (show pattern if tile is applied)
            const pattern = context.createPattern(patternImage, 'repeat')
            context.fillStyle = pattern
          } else {
            context.fillStyle = getFill()
          }
          context.fill()

          // Draw stroke
          context.strokeStyle = isSelected ? '#007bff' : isHovered ? '#666' : '#999'
          context.lineWidth = isSelected ? 3 : 1
          context.stroke()

          // Update shape's fill for hit detection
          shape.fill(getFill() || baseFill)
        }}
        hitFunc={(context, shape) => {
          // Define hit detection area - same as the polygon
          context.beginPath()
          context.moveTo(transformedPoints[0], transformedPoints[1])
          for (let i = 2; i < transformedPoints.length; i += 2) {
            context.lineTo(transformedPoints[i], transformedPoints[i + 1])
          }
          context.closePath()
          context.fillStrokeShape(shape)
        }}
        fill={getFill() || baseFill}
        stroke={isSelected ? '#007bff' : isHovered ? '#666' : '#999'}
        strokeWidth={isSelected ? 3 : 1}
        listening={true}
        onClick={onClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false)
          document.body.style.cursor = 'default'
        }}
        onMouseOver={() => {
          document.body.style.cursor = 'pointer'
        }}
    />
  )
}

export default WallArea
